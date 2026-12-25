from dataclasses import dataclass, field

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.security.tokens import (
    AccessToken,
    create_refresh_token,
    hash_refresh_token,
    read_access_token,
)
from src.modules.accounts.entities import Account
from src.modules.auth.sessions.entities import USER_AGENT_MAX_LENGTH, DeviceSession


@dataclass(frozen=True)
class Device:
    """What a request says about the device it comes from."""

    user_agent: str | None


@dataclass(frozen=True)
class SignedIn:
    """An account signed in on the device that made the request."""

    account: Account
    session: DeviceSession


@dataclass(frozen=True)
class OpenedSession(SignedIn):
    """A session just opened."""

    # What the device must keep from now on.
    refresh_token: str = field(repr=False)


class SessionsService:
    """Signs devices in to accounts."""

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def open(self, account: Account, device: Device) -> OpenedSession:
        """Sign a device in to an account, and save everything done so far."""
        token = create_refresh_token()
        opened = DeviceSession(
            account_id=account.id,
            refresh_token_hash=hash_refresh_token(token),
            user_agent=device.user_agent[:USER_AGENT_MAX_LENGTH] if device.user_agent else None,
        )
        self.session.add(opened)
        await self.session.commit()
        return OpenedSession(account, opened, refresh_token=token)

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
