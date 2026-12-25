from pydantic import BaseModel

from src.modules.auth.pins.requests import PinDigits


class NewPinRequest(BaseModel):
    pin: PinDigits
