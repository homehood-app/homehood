from pydantic import BaseModel, Field

from src.modules.auth.pins.requests import PinDigits, PinOrPasswordRequest


class NewPinRequest(BaseModel):
    pin: PinDigits


class ChangePinRequest(PinOrPasswordRequest):
    """The new PIN, with the current one or the password."""

    pin: PinDigits | None = Field(default=None, description="The current one.")
    new_pin: PinDigits
