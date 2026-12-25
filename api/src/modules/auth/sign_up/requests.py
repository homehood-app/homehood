from uuid import UUID

from pydantic import BaseModel, Field

from src.modules.accounts.fields import Email, Name, NewPassword
from src.modules.auth.confirmation_codes.requests import CodeRequest


class SignUpRequest(BaseModel):
    name: Name
    email: Email
    password: NewPassword


class NewCodeRequest(BaseModel):
    sign_up_id: UUID
    email: Email | None = Field(
        default=None, description="The corrected address, when the first one was wrong."
    )


class ConfirmSignUpRequest(CodeRequest):
    sign_up_id: UUID
