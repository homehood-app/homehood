from typing import Self
from uuid import UUID

from pydantic import BaseModel

from src.modules.accounts.entities import Account


class AccountResource(BaseModel):
    """The account in use, as its holder sees it."""

    id: UUID
    name: str
    email: str

    @classmethod
    def of(cls, account: Account) -> Self:
        return cls(
            id=account.id,
            name=account.name,
            email=account.email,
        )
