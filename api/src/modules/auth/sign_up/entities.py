from datetime import datetime
from uuid import UUID, uuid7

from sqlalchemy import DateTime
from sqlmodel import Field, SQLModel

from src.core.clock import utc_now
from src.modules.accounts.fields import EMAIL_MAX_LENGTH, NAME_MAX_LENGTH


class PendingSignUp(SQLModel, table=True):
    """A sign-up that waits for its confirmation code. It is not an account, and does not hold
    the email address: several can have the same one, and the first to confirm it gets it.
    """

    __tablename__ = "pending_sign_ups"

    id: UUID = Field(default_factory=uuid7, primary_key=True)
    name: str = Field(max_length=NAME_MAX_LENGTH)
    email: str = Field(max_length=EMAIL_MAX_LENGTH)
    password_hash: str
    created_at: datetime = Field(
        default_factory=utc_now, sa_type=DateTime(timezone=True), index=True
    )
