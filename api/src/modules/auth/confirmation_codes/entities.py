from datetime import datetime
from uuid import UUID, uuid7

from sqlalchemy import CheckConstraint, DateTime
from sqlmodel import Field, SQLModel


class ConfirmationCode(SQLModel, table=True):
    """The code last sent to an email address, for a sign-up or for an account."""

    __tablename__ = "confirmation_codes"
    __table_args__ = (
        CheckConstraint("num_nonnulls(pending_sign_up_id, account_id) = 1", name="one_owner"),
    )

    id: UUID = Field(default_factory=uuid7, primary_key=True)
    # Unique, so a new code always takes the place of the previous one.
    pending_sign_up_id: UUID | None = Field(
        default=None, foreign_key="pending_sign_ups.id", ondelete="CASCADE", unique=True
    )
    account_id: UUID | None = Field(
        default=None, foreign_key="accounts.id", ondelete="CASCADE", unique=True
    )
    code_hash: str
    wrong_tries: int = 0
    expires_at: datetime = Field(sa_type=DateTime(timezone=True))
