from typing import Self
from uuid import UUID

from pydantic import BaseModel, Field

from src.core.config import settings
from src.modules.accounts.entities import Account


class AccountResource(BaseModel):
    """The account in use, as its holder sees it."""

    id: UUID
    name: str
    email: str
    needs_email_confirmation: bool = Field(
        description="Whether to show the notice that the email address is not confirmed. "
        "Always false when the installation does not ask for confirmation."
    )

    @classmethod
    def of(cls, account: Account) -> Self:
        return cls(
            id=account.id,
            name=account.name,
            email=account.email,
            needs_email_confirmation=settings.confirms_email and account.email_confirmed_at is None,
        )
