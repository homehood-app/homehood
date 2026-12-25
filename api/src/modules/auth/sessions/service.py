from collections.abc import Mapping, Sequence
from dataclasses import dataclass, field
from datetime import timedelta
from uuid import UUID

from pydantic import SecretStr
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
from src.modules.auth.pins.entities import Pin
from src.modules.auth.pins.requests import PinOrPasswordRequest
from src.modules.auth.pins.service import Opening, PinsService
from src.modules.auth.sessions.entities import USER_AGENT_MAX_LENGTH, DeviceSession
from src.modules.auth.sessions.exceptions import (
    DeviceNotFoundError,
    SessionEndedError,
    WrongCredentialsError,
    WrongPasswordError,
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
    # None when the account has no PIN on this device.
    pin: Pin | None = None


@dataclass(frozen=True)
class AccountOnDevice(SignedIn):
    """An account signed in on a device, whether or not it is the one in use."""

    is_open: bool = field(kw_only=True)


@dataclass(frozen=True)
class OpenedSession:
    """A session that can be used from now on: just started, refreshed or opened."""

    account: Account
    session: DeviceSession
    # What the device must keep from now on, or none when what it has is still good.
    refresh_token: str | None = field(repr=False)
    # Sessions the device no longer needs, because this one took their place.
    replaced: Sequence[UUID] = ()
    # None when the account has no PIN on this device.
    opening: Opening | None = None


class SessionsService:
    """Signs devices in to accounts and out of them, and opens the accounts that have a PIN."""

    def __init__(
        self,
        session: AsyncSession,
        *,
        accounts: AccountsService,
        pins: PinsService,
        rate_limits: RateLimitsService,
    ) -> None:
        self.session = session
        self.accounts = accounts
        self.pins = pins
        self.rate_limits = rate_limits

    async def sign_in(self, data: SignInRequest, device: Device, network: str) -> OpenedSession:
        """Start a session for whoever knows the password."""
        account = await self._find_by_password(data.email, data.password, network)
        if account is None:
            raise WrongCredentialsError
        return await self.start(account, device)

    async def start(self, account: Account, device: Device) -> OpenedSession:
        """Sign a device in to an account, and save everything done so far."""
        # What the device already had with this account ends: it is one device, listed once.
        replaced = await self._find_sessions_held_by(device, account.id)
        replaced_ids = [held.id for held in replaced]
        token = create_refresh_token()
        started = DeviceSession(
            account_id=account.id,
            refresh_token_hash=hash_refresh_token(token),
            user_agent=device.user_agent[:USER_AGENT_MAX_LENGTH] if device.user_agent else None,
        )
        self.session.add(started)
        await self.session.flush()
        # Before the old session ends, because its PIN would end with it.
        opening = await self.pins.move(replaced_ids, started.id) if replaced else None
        await self.session.flush()
        for held in replaced:
            await self.session.delete(held)
        await self.session.commit()
        return OpenedSession(
            account, started, refresh_token=token, replaced=replaced_ids, opening=opening
        )

    async def refresh(self, session_id: UUID, token: str, pin_key: str | None) -> OpenedSession:
        """Exchange a refresh token for a new one.

        Raise SessionEndedError when it is no good, and PinRequiredError when the account has a
        PIN and the key does not open it.
        """
        held = await self._lock_held(session_id, token)
        return await self._renew(held, token, self.pins.check_key(held.pin, pin_key))

    async def open(
        self, session_id: UUID, token: str, proof: PinOrPasswordRequest, network: str
    ) -> OpenedSession:
        """Open an account that has a PIN, for whoever knows the PIN or the password."""
        held = await self._lock_held(session_id, token)
        if held.pin is None:
            # Somebody turned the PIN off meanwhile, so there is nothing to ask for.
            return await self._renew(held, token, None)
        await self.prove(held, proof, network)
        held = await self._lock_held(session_id, token)
        return await self._renew(held, token, self.pins.open(held.pin) if held.pin else None)

    async def close(self, session_id: UUID, token: str) -> None:
        """Ask for the PIN of an account again, on this device. Without a PIN nothing changes."""
        held = await self._lock_held(session_id, token)
        if held.pin is not None:
            self.pins.close(held.pin)
        await self.session.commit()

    async def keep_open(self, signed_in: SignedIn) -> None:
        """Note that the person is using the account."""
        if signed_in.pin is not None:
            await self.pins.keep_open(signed_in.pin)
            await self.session.commit()

    async def prove(self, signed_in: SignedIn, proof: PinOrPasswordRequest, network: str) -> None:
        """Check the PIN or the password of an account that has a PIN, and lock its session.

        Raise WrongPinError, PinBlockedError or WrongPasswordError. The caller commits.
        """
        session_id = signed_in.session.id
        if proof.pin is not None:
            await self.lock(session_id)
            await self.pins.check(session_id, proof.pin)
            return
        assert proof.password is not None
        email = signed_in.account.email
        if await self._find_by_password(email, proof.password, network) is None:
            raise WrongPasswordError
        await self.lock(session_id)
        await self.pins.accept_again(session_id)

    async def lock(self, session_id: UUID) -> SignedIn:
        """Get a session as it is now, and keep other requests from changing it or its PIN."""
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
        # After the lock, or it could be the PIN from before another request changed it.
        return SignedIn(account, device_session, await self.pins.find(session_id))

    async def authenticate(self, access_token: str) -> SignedIn | None:
        """Find who an access token belongs to, as long as the device is still signed in.

        Raise PinRequiredError when the account has a PIN and was closed since.
        """
        token: AccessToken | None = read_access_token(access_token)
        if token is None:
            return None
        statement = (
            select(DeviceSession, Account, Pin)
            .join(Account)
            .outerjoin(Pin)
            .where(DeviceSession.id == token.session_id, Account.id == token.account_id)
            .execution_options(populate_existing=True)
        )
        row = (await self.session.exec(statement)).first()
        if row is None:
            return None
        device_session, account, pin = row
        self.pins.check_opening(pin, token.opening_id)
        return SignedIn(account, device_session, pin)

    async def list_on_device(self, device: Device) -> tuple[list[AccountOnDevice], list[UUID]]:
        """List the accounts signed in on a device, and the sessions it holds that have ended."""
        if not device.refresh_tokens:
            return [], []
        statement = (
            select(DeviceSession, Account, Pin)
            .join(Account)
            .outerjoin(Pin)
            .where(col(DeviceSession.id).in_(device.refresh_tokens))
            .order_by(col(DeviceSession.id))
        )
        rows = (await self.session.exec(statement)).all()
        ended = device.refresh_tokens.keys() - {device_session.id for device_session, _, _ in rows}
        # One with an old token is left out, and only refreshing decides what it means: another tab
        # may have replaced the token just now.
        accounts = [
            AccountOnDevice(account, device_session, pin, is_open=self.pins.is_open(pin))
            for device_session, account, pin in rows
            if _is_held(device_session, device.refresh_tokens[device_session.id])
        ]
        return accounts, sorted(ended)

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

    async def _find_by_password(
        self, email: str, password: SecretStr, network: str
    ) -> Account | None:
        """Find the account with this address and this password. The caller commits.

        Only failures count for the limits. It ends the transaction.
        """
        attempts = (
            SIGN_IN_TO_ADDRESS_FROM_NETWORK.of(email, network),
            SIGN_IN_TO_ADDRESS.of(email),
            SIGN_IN_FROM_NETWORK.of(network),
        )
        # Before looking for the account, so the answer is the same whether it exists or not.
        await self.rate_limits.use(*attempts)
        account = await self.accounts.find_by_email(email)
        await release_connection(self.session)
        password_hash = account.password_hash if account else None
        if not await verify_password(password.get_secret_value(), password_hash):
            return None
        await self.rate_limits.give_back(*attempts)
        return account

    async def _lock_held(self, session_id: UUID, token: str) -> SignedIn:
        """Lock a session for the device that holds it, or raise SessionEndedError.

        Each token is good for one exchange, so a token seen again was copied, or its answer
        never arrived. See docs/decisions/0005 for how the two are told apart.
        """
        held = await self.lock(session_id)
        if not _is_held(held.session, token):
            await self.session.delete(held.session)
            await self.session.commit()
            logger.warning("Ended session %s: it was used with an old token", session_id)
            raise SessionEndedError
        return held

    async def _renew(self, held: SignedIn, token: str, opening: Opening | None) -> OpenedSession:
        """Replace the refresh token of a locked session, and save everything done so far."""
        device_session = held.session
        now = utc_now()
        token_hash = hash_refresh_token(token)
        new_token: str | None = create_refresh_token()

        if same_hash(token_hash, device_session.refresh_token_hash):
            device_session.previous_refresh_token_hash = token_hash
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
        return OpenedSession(held.account, device_session, refresh_token=new_token, opening=opening)

    async def _find_sessions_held_by(self, device: Device, account_id: UUID) -> list[DeviceSession]:
        """Find what a device already has with an account, and lock it."""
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
        return [
            session
            for session in (await self.session.exec(statement)).all()
            if _is_held(session, device.refresh_tokens[session.id])
        ]


def _is_held(session: DeviceSession, token: str) -> bool:
    """Say whether a refresh token is the current one of a session, or the one before."""
    token_hash = hash_refresh_token(token)
    return same_hash(token_hash, session.refresh_token_hash) or same_hash(
        token_hash, session.previous_refresh_token_hash or ""
    )
