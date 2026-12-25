from collections.abc import Mapping, Sequence
from dataclasses import dataclass, field
from datetime import timedelta
from uuid import UUID

from sqlmodel import col, delete, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.clock import utc_now
from src.core.database.session import release_connection
from src.core.logging import get_logger
from src.core.security.hashes import same_hash
from src.core.security.passwords import verify_password
from src.core.security.tokens import (
    AccessToken,
    create_refresh_token,
    hash_refresh_token,
    read_access_token,
)
from src.modules.accounts.entities import Account
from src.modules.accounts.service import AccountsService
from src.modules.auth.sessions.entities import USER_AGENT_MAX_LENGTH, DeviceSession
from src.modules.auth.sessions.exceptions import (
    DeviceNotFoundError,
    SessionEndedError,
    WrongCredentialsError,
)
from src.modules.auth.sessions.limits import (
    SIGN_IN_FROM_NETWORK,
    SIGN_IN_TO_ADDRESS,
    SIGN_IN_TO_ADDRESS_FROM_NETWORK,
)
from src.modules.auth.sessions.requests import SignInRequest
from src.modules.rate_limits.service import RateLimitsService

# Two tabs can refresh at the same moment with the same token. Within this time, the second
# one is not a sign of anything.
PARALLEL_REFRESH_WINDOW = timedelta(seconds=30)

logger = get_logger(__name__)


@dataclass(frozen=True)
class Device:
    """What a request says about the device it comes from."""

    user_agent: str | None
    # The refresh token of each session the device holds.
    refresh_tokens: Mapping[UUID, str] = field(default_factory=dict, repr=False)


@dataclass(frozen=True)
class SignedIn:
    """An account signed in on the device that made the request."""

    account: Account
    session: DeviceSession


@dataclass(frozen=True)
class OpenedSession(SignedIn):
    """A session just opened or refreshed."""

    # What the device must keep from now on, or none when what it has is still good.
    refresh_token: str | None = field(repr=False)
    # Sessions the device no longer needs, because this one took their place.
    replaced: Sequence[UUID] = ()


class SessionsService:
    """Signs devices in to accounts, and out of them."""

    def __init__(
        self, session: AsyncSession, *, accounts: AccountsService, rate_limits: RateLimitsService
    ) -> None:
        self.session = session
        self.accounts = accounts
        self.rate_limits = rate_limits

    async def sign_in(self, data: SignInRequest, device: Device, network: str) -> OpenedSession:
        """Open a session for whoever knows the password."""
        attempts = (
            SIGN_IN_TO_ADDRESS_FROM_NETWORK.of(data.email, network),
            SIGN_IN_TO_ADDRESS.of(data.email),
            SIGN_IN_FROM_NETWORK.of(network),
        )
        # Before looking for the account, so the answer is the same whether it exists or not.
        await self.rate_limits.use(*attempts)
        account = await self.accounts.find_by_email(data.email)
        await release_connection(self.session)
        password_hash = account.password_hash if account else None
        matches = await verify_password(data.password.get_secret_value(), password_hash)
        if account is None or not matches:
            raise WrongCredentialsError
        await self.rate_limits.give_back(*attempts)
        return await self.open(account, device)

    async def open(self, account: Account, device: Device) -> OpenedSession:
        """Sign a device in to an account, and save everything done so far."""
        replaced = await self._end_sessions_held_by(device, account.id)
        token = create_refresh_token()
        opened = DeviceSession(
            account_id=account.id,
            refresh_token_hash=hash_refresh_token(token),
            user_agent=device.user_agent[:USER_AGENT_MAX_LENGTH] if device.user_agent else None,
        )
        self.session.add(opened)
        await self.session.commit()
        return OpenedSession(account, opened, refresh_token=token, replaced=replaced)

    async def refresh(self, session_id: UUID, token: str) -> OpenedSession:
        """Exchange a refresh token for a new one. Raise SessionEndedError when it is no good.

        Each token is good for one exchange, so a token seen again was copied, or its answer
        never arrived. See docs/decisions/0005 for how the two are told apart.
        """
        # The lock makes two refreshes of the same session happen one after the other.
        statement = (
            select(DeviceSession, Account)
            .join(Account)
            .where(DeviceSession.id == session_id)
            .with_for_update(of=DeviceSession)
            .execution_options(populate_existing=True)
        )
        row = (await self.session.exec(statement)).first()
        if row is None:
            raise SessionEndedError
        device_session, account = row
        now = utc_now()
        token_hash = hash_refresh_token(token)
        new_token: str | None = create_refresh_token()

        if same_hash(token_hash, device_session.refresh_token_hash):
            device_session.previous_refresh_token_hash = token_hash
        elif not same_hash(token_hash, device_session.previous_refresh_token_hash or ""):
            await self.session.delete(device_session)
            await self.session.commit()
            logger.warning("Ended session %s: it was refreshed with an old token", session_id)
            raise SessionEndedError
        elif now - (device_session.refresh_token_replaced_at or now) <= PARALLEL_REFRESH_WINDOW:
            new_token = None
        # Otherwise the device never got the current token. The one it has stays as the
        # previous one, so whoever holds the current one is refused: it was not the device.

        if new_token is not None:
            device_session.refresh_token_hash = hash_refresh_token(new_token)
            device_session.refresh_token_replaced_at = now
        device_session.last_used_at = now
        self.session.add(device_session)
        await self.session.commit()
        return OpenedSession(account, device_session, refresh_token=new_token)

    async def authenticate(self, access_token: str) -> SignedIn | None:
        """Find who an access token belongs to, as long as the device is still signed in."""
        token: AccessToken | None = read_access_token(access_token)
        if token is None:
            return None
        statement = (
            select(DeviceSession, Account)
            .join(Account)
            .where(DeviceSession.id == token.session_id, Account.id == token.account_id)
        )
        row = (await self.session.exec(statement)).first()
        if row is None:
            return None
        device_session, account = row
        return SignedIn(account, device_session)

    async def list_devices(self, account_id: UUID) -> Sequence[DeviceSession]:
        """List the devices signed in to an account, the last used first."""
        statement = (
            select(DeviceSession)
            .where(DeviceSession.account_id == account_id)
            .order_by(col(DeviceSession.last_used_at).desc(), col(DeviceSession.id).desc())
        )
        return (await self.session.exec(statement)).all()

    async def end(self, account_id: UUID, session_id: UUID) -> None:
        """Sign a device out of an account."""
        statement = (
            select(DeviceSession)
            .where(DeviceSession.id == session_id, DeviceSession.account_id == account_id)
            .with_for_update()
        )
        device_session = (await self.session.exec(statement)).first()
        if device_session is None:
            raise DeviceNotFoundError
        await self.session.delete(device_session)
        await self.session.commit()

    async def end_all(self, account_id: UUID) -> None:
        """Sign every device out of an account."""
        # One statement, so it is all of them or none.
        await self.session.exec(
            delete(DeviceSession).where(col(DeviceSession.account_id) == account_id)
        )
        await self.session.commit()

    async def _end_sessions_held_by(self, device: Device, account_id: UUID) -> list[UUID]:
        """End what the device already had with this account: it is one device, listed once."""
        if not device.refresh_tokens:
            return []
        statement = (
            select(DeviceSession)
            .where(
                DeviceSession.account_id == account_id,
                col(DeviceSession.id).in_(device.refresh_tokens),
            )
            .with_for_update()
        )
        ended: list[UUID] = []
        for held in (await self.session.exec(statement)).all():
            token_hash = hash_refresh_token(device.refresh_tokens[held.id])
            if same_hash(token_hash, held.refresh_token_hash) or same_hash(
                token_hash, held.previous_refresh_token_hash or ""
            ):
                await self.session.delete(held)
                ended.append(held.id)
        return ended
