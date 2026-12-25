from datetime import datetime
from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import BaseModel, Field

from src.modules.auth.sessions.resources import SignedInResource
from src.modules.auth.sign_up.service import WaitingForCode


class PendingSignUpResource(BaseModel):
    """A sign-up that waits for its confirmation code. There is no account yet."""

    email: str = Field(description="Where the code was sent.")
    code_expires_at: datetime
    status: Literal["waiting_for_code"] = "waiting_for_code"
    sign_up_id: UUID

    @classmethod
    def of(cls, waiting: WaitingForCode) -> Self:
        return cls(
            sign_up_id=waiting.sign_up_id,
            email=waiting.sent.email,
            code_expires_at=waiting.sent.expires_at,
        )


SignUpResource = Annotated[SignedInResource | PendingSignUpResource, Field(discriminator="status")]
