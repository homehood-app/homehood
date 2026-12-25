from pydantic import BaseModel, Field, SecretStr

from src.modules.accounts.fields import Email, Password


class SignInRequest(BaseModel):
    email: Email
    password: Password


class RefreshRequest(BaseModel):
    pin_key: SecretStr | None = Field(
        default=None,
        max_length=64,
        description="The one the account was opened with, when it has a PIN on this device.",
    )
