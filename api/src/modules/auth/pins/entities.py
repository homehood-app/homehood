from datetime import datetime
from uuid import UUID, uuid7

from sqlalchemy import DateTime
from sqlmodel import Field, SQLModel

from src.core.clock import utc_now


class Pin(SQLModel, table=True):
    """The PIN of an account on one device, and whether the account is open there."""

    __tablename__ = "pins"

    # The hash is made with it, so the PIN can move to another session.
    id: UUID = Field(default_factory=uuid7, primary_key=True)
    session_id: UUID = Field(foreign_key="device_sessions.id", ondelete="CASCADE", unique=True)
    pin_hash: str
    # In a row: the right PIN and the password start it again.
    wrong_tries: int = 0
    # Changes each time the account is opened, and is empty once somebody closes it.
    opening_id: UUID | None = None
    # When the person last did something, as the client says.
    last_active_at: datetime = Field(default_factory=utc_now, sa_type=DateTime(timezone=True))
