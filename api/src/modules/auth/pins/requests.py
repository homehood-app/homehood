from typing import Annotated, Self

from pydantic import BaseModel, Field, StringConstraints, model_validator

from src.modules.accounts.fields import Password

PinDigits = Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^[0-9]{4}$")]


class NewPinRequest(BaseModel):
    pin: PinDigits


class PinOrPasswordRequest(BaseModel):
    """What shows that it is the holder of the account: the PIN or the password, never both."""

    pin: PinDigits | None = None
    password: Password | None = None

    @model_validator(mode="after")
    def _check_there_is_one(self) -> Self:
        if (self.pin is None) == (self.password is None):
            raise ValueError("send the PIN or the password")
        return self


class ChangePinRequest(PinOrPasswordRequest):
    """The new PIN, with the current one or the password."""

    pin: PinDigits | None = Field(default=None, description="The current one.")
    new_pin: PinDigits
