from datetime import datetime
from uuid import UUID, uuid7

from sqlalchemy import DateTime
from sqlmodel import Field, SQLModel

from src.core.clock import utc_now
from src.modules.accounts.fields import EMAIL_MAX_LENGTH, NAME_MAX_LENGTH


class Account(SQLModel, table=True):
    __tablename__ = "accounts"

    id: UUID = Field(default_factory=uuid7, primary_key=True)
    name: str = Field(max_length=NAME_MAX_LENGTH)
    # In lower case (see fields.py), so capital letters do not make another address.
    email: str = Field(max_length=EMAIL_MAX_LENGTH, unique=True)
    password_hash: str
    # Empty when the address was given while the installation did not ask to confirm it.
    email_confirmed_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))
    created_at: datetime = Field(default_factory=utc_now, sa_type=DateTime(timezone=True))
    updated_at: datetime = Field(
        default_factory=utc_now,
        sa_type=DateTime(timezone=True),
        sa_column_kwargs={"onupdate": utc_now},
    )
