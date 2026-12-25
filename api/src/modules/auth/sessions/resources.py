from typing import Literal, Self
from uuid import UUID

from pydantic import BaseModel, Field

from src.core.security.tokens import ACCESS_TOKEN_LIFETIME, AccessToken, create_access_token
from src.modules.accounts.resources import AccountResource
from src.modules.auth.sessions.service import OpenedSession


class SignedInResource(BaseModel):
    """An account signed in on this device. The refresh token comes in a cookie, not here."""

    status: Literal["signed_in"] = "signed_in"
    session_id: UUID
    access_token: str
    access_token_expires_in: int = Field(description="In seconds.")
    account: AccountResource

    @classmethod
    def of(cls, opened: OpenedSession) -> Self:
        return cls(
            session_id=opened.session.id,
            access_token=create_access_token(AccessToken(opened.account.id, opened.session.id)),
            access_token_expires_in=int(ACCESS_TOKEN_LIFETIME.total_seconds()),
            account=AccountResource.of(opened.account),
        )
