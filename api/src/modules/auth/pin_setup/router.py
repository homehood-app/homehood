from fastapi import APIRouter, status

from src.core.errors.contract import ACCOUNT_IN_USE, INVALID, TOO_MANY, errors
from src.core.network import NetworkDep
from src.modules.auth.pin_setup.dependencies import PinSetupServiceDep
from src.modules.auth.pin_setup.requests import ChangePinRequest, NewPinRequest
from src.modules.auth.pins.exceptions import WRONG_PROOF
from src.modules.auth.pins.requests import PinOrPasswordRequest
from src.modules.auth.sessions.dependencies import SignedInDep
from src.modules.auth.sessions.resources import SignedInResource

router = APIRouter(prefix="/sessions/current/pin", tags=["PIN"])

NO_PIN = {409: "`no_pin`: the account has no PIN on this device."}


@router.post(
    "",
    summary="Turn a PIN on",
    status_code=status.HTTP_201_CREATED,
    responses=errors(
        ACCOUNT_IN_USE | {409: "`pin_already_on`: the account has a PIN on this device."} | INVALID
    ),
)
async def turn_on_pin(
    data: NewPinRequest, signed_in: SignedInDep, service: PinSetupServiceDep
) -> SignedInResource:
    """Protect the account in use with a PIN, on this device and no other.

    The account stays open with the key and the access token of the answer. The access tokens from
    before stop working.
    """
    return SignedInResource.of(await service.turn_on(signed_in, data.pin))


@router.put(
    "",
    summary="Change the PIN",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=errors(WRONG_PROOF | ACCOUNT_IN_USE | NO_PIN | INVALID | TOO_MANY),
)
async def change_pin(
    data: ChangePinRequest,
    signed_in: SignedInDep,
    network: NetworkDep,
    service: PinSetupServiceDep,
) -> None:
    """Change the PIN of the account in use, with the current one or the password."""
    await service.change(signed_in, data, network)


# Not a DELETE, because it needs a body, and not everything on the way lets one through.
@router.post(
    "/turn-off",
    summary="Turn the PIN off",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=errors(WRONG_PROOF | ACCOUNT_IN_USE | NO_PIN | INVALID | TOO_MANY),
)
async def turn_off_pin(
    data: PinOrPasswordRequest,
    signed_in: SignedInDep,
    network: NetworkDep,
    service: PinSetupServiceDep,
) -> None:
    """Remove the PIN of the account in use, with the current one or the password."""
    await service.turn_off(signed_in, data, network)
