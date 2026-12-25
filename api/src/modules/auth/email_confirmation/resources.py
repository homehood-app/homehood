from datetime import datetime
from typing import Self

from pydantic import BaseModel, Field

from src.modules.auth.confirmation_codes.service import SentCode


class SentCodeResource(BaseModel):
    """A confirmation code on its way."""

    email: str = Field(description="Where the code was sent.")
    code_expires_at: datetime

    @classmethod
    def of(cls, sent: SentCode) -> Self:
        return cls(email=sent.email, code_expires_at=sent.expires_at)
