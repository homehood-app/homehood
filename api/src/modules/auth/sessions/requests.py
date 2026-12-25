from typing import Annotated

from pydantic import BaseModel, Field, SecretStr

from src.modules.accounts.fields import PASSWORD_MAX_LENGTH, Email


class SignInRequest(BaseModel):
    email: Email
    # Its length is not checked against the rules of a new one: a short one is just wrong.
    password: Annotated[SecretStr, Field(max_length=PASSWORD_MAX_LENGTH)]
