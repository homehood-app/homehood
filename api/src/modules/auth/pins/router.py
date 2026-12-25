from fastapi import APIRouter, status

from src.core.errors.contract import errors
from src.core.errors.exceptions import InvalidRequestError
from src.core.network import NetworkDep
from src.modules.auth.pins.dependencies import PinsServiceDep
from src.modules.auth.pins.exceptions import WRONG_PROOF, NoPinError, PinAlreadyOnError
from src.modules.auth.pins.requests import (
    ChangePinRequest,
    NewPinRequest,
    PinOrPasswordRequest,
)
from src.modules.auth.sessions.dependencies import ACCOUNT_IN_USE, SignedInDep
from src.modules.auth.sessions.resources import SignedInResource
from src.modules.rate_limits.exceptions import TooManyAttemptsError

router = APIRouter(prefix="/sessions/current/pin", tags=["PIN"])

# Changing a PIN and turning it off answer the same.
PIN_ERRORS = errors(
    *WRONG_PROOF, *ACCOUNT_IN_USE, NoPinError, InvalidRequestError, TooManyAttemptsError
)


@router.post(
    "",
    summary="Turn a PIN on",
    status_code=status.HTTP_201_CREATED,
    responses=errors(*ACCOUNT_IN_USE, PinAlreadyOnError, InvalidRequestError),
)
async def turn_on_pin(
    data: NewPinRequest, signed_in: SignedInDep, service: PinsServiceDep
) -> SignedInResource:
    """Protect the account in use with a PIN, on this device and no other.

    The account stays open with the key and the access token of the answer. The access tokens from
    before stop working.
    """
    opening = await service.turn_on(signed_in.session.id, data.pin)
    return SignedInResource.of(signed_in.opened_with(opening))


@router.put(
    "",
    summary="Change the PIN",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=PIN_ERRORS,
)
async def change_pin(
    data: ChangePinRequest,
    signed_in: SignedInDep,
    network: NetworkDep,
    service: PinsServiceDep,
) -> None:
    """Change the PIN of the account in use, with the current one or the password."""
    await service.change(signed_in.session.id, signed_in.account.email, data, network)


# Not a DELETE, because it needs a body, and not everything on the way lets one through.
@router.post(
    "/turn-off",
    summary="Turn the PIN off",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=PIN_ERRORS,
)
async def turn_off_pin(
    data: PinOrPasswordRequest,
    signed_in: SignedInDep,
    network: NetworkDep,
    service: PinsServiceDep,
) -> None:
    """Remove the PIN of the account in use, with the current one or the password."""
    await service.turn_off(signed_in.session.id, signed_in.account.email, data, network)
