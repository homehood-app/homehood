from datetime import datetime
from uuid import UUID, uuid7

from sqlalchemy import DateTime
from sqlmodel import Field, SQLModel

from src.core.clock import utc_now

USER_AGENT_MAX_LENGTH = 512


class DeviceSession(SQLModel, table=True):
    """An account signed in on a device. It lasts until somebody signs the device out."""

    __tablename__ = "device_sessions"

    id: UUID = Field(default_factory=uuid7, primary_key=True)
    account_id: UUID = Field(foreign_key="accounts.id", ondelete="CASCADE", index=True)
    refresh_token_hash: str
    # The token before the current one, for when the device never got the current one.
    previous_refresh_token_hash: str | None = None
    refresh_token_replaced_at: datetime | None = Field(
        default=None, sa_type=DateTime(timezone=True)
    )
    user_agent: str | None = Field(default=None, max_length=USER_AGENT_MAX_LENGTH)
    created_at: datetime = Field(default_factory=utc_now, sa_type=DateTime(timezone=True))
    last_used_at: datetime = Field(default_factory=utc_now, sa_type=DateTime(timezone=True))
