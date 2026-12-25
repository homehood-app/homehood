from datetime import datetime
from typing import Literal, Self
from uuid import UUID

from pydantic import BaseModel, Field

from src.modules.accounts.resources import AccountResource
from src.modules.auth.sessions.entities import DeviceSession
from src.modules.auth.sessions.service import AccountOnDevice, OpenedSession
from src.modules.auth.sessions.tokens import (
    ACCESS_TOKEN_LIFETIME,
    AccessToken,
    create_access_token,
)


class SignedInResource(BaseModel):
    """An account signed in on this device. The refresh token comes in a cookie, not here."""

    status: Literal["signed_in"] = "signed_in"
    session_id: UUID = Field(description="What to refresh, once the access token expires.")
    access_token: str
    access_token_expires_in: int = Field(description="In seconds.")
    account: AccountResource
    pin_key: str | None = Field(
        default=None,
        description="Only when the account has a PIN on this device. Send it to refresh, and "
        "forget it when the tab closes, so that Homehood asks for the PIN when it is opened.",
    )

    @classmethod
    def of(cls, opened: OpenedSession) -> Self:
        opening = opened.opening
        token = AccessToken(opened.account.id, opened.session.id, opening.id if opening else None)
        return cls(
            session_id=opened.session.id,
            access_token=create_access_token(token),
            access_token_expires_in=int(ACCESS_TOKEN_LIFETIME.total_seconds()),
            account=AccountResource.of(opened.account),
            pin_key=opening.key if opening else None,
        )


class DeviceResource(BaseModel):
    """A device signed in to the account."""

    session_id: UUID
    user_agent: str | None = Field(description="What the browser or app says it is.")
    signed_in_at: datetime
    last_used_at: datetime = Field(description="Precise to about 10 minutes.")
    is_current: bool

    @classmethod
    def of(cls, session: DeviceSession, *, current_id: UUID) -> Self:
        return cls(
            session_id=session.id,
            user_agent=session.user_agent,
            signed_in_at=session.created_at,
            last_used_at=session.last_used_at,
            is_current=session.id == current_id,
        )


class AccountOnDeviceResource(BaseModel):
    """An account signed in on this device, for whoever chooses which one to use."""

    session_id: UUID = Field(description="What to refresh or open, to put the account in use.")
    account_id: UUID
    name: str
    email: str
    has_pin: bool
    is_open: bool = Field(
        description="False when only the PIN or the password opens the account. True does not "
        "mean that this tab can use it: when the account has a PIN, refreshing needs the key."
    )

    @classmethod
    def of(cls, on_device: AccountOnDevice) -> Self:
        return cls(
            session_id=on_device.session.id,
            account_id=on_device.account.id,
            name=on_device.account.name,
            email=on_device.account.email,
            has_pin=on_device.pin is not None,
            is_open=on_device.is_open,
        )
