from fastapi import APIRouter, Response, status

from src.core.errors.contract import EMAIL_NOT_SENT, INVALID, TOO_MANY, errors
from src.core.i18n.language import LanguageDep
from src.core.network import NetworkDep
from src.modules.auth.confirmation_codes.exceptions import WRONG_CODE
from src.modules.auth.sessions.dependencies import DeviceDep, SessionCookiesDep
from src.modules.auth.sessions.resources import SignedInResource
from src.modules.auth.sign_up.dependencies import SignUpServiceDep
from src.modules.auth.sign_up.requests import (
    ConfirmSignUpRequest,
    NewCodeRequest,
    SignUpRequest,
)
from src.modules.auth.sign_up.resources import PendingSignUpResource, SignUpResource
from src.modules.auth.sign_up.service import WaitingForCode

router = APIRouter(prefix="/sign-up", tags=["Sign-up"])

EMAIL_IN_USE = {409: "The email address already has an account."}
NO_SIGN_UP = {404: "The sign-up does not exist, or is more than a day old."}


@router.post(
    "",
    summary="Sign up",
    status_code=status.HTTP_201_CREATED,
    responses=errors(EMAIL_IN_USE | INVALID | TOO_MANY | EMAIL_NOT_SENT),
)
async def sign_up(
    data: SignUpRequest,
    device: DeviceDep,
    network: NetworkDep,
    language: LanguageDep,
    service: SignUpServiceDep,
    cookies: SessionCookiesDep,
    response: Response,
) -> SignUpResource:
    """Sign up for a full account.

    Where the installation asks to confirm the email address, this sends a code and there is no
    account until it is confirmed. Elsewhere, the account exists at once and is signed in.
    """
    result = await service.start(data, device, network, language)
    if isinstance(result, WaitingForCode):
        return PendingSignUpResource.of(result)
    cookies.keep(response, result)
    return SignedInResource.of(result)


@router.post(
    "/code",
    summary="Send a new code",
    responses=errors(NO_SIGN_UP | EMAIL_IN_USE | INVALID | TOO_MANY | EMAIL_NOT_SENT),
)
async def send_new_sign_up_code(
    data: NewCodeRequest,
    network: NetworkDep,
    language: LanguageDep,
    service: SignUpServiceDep,
) -> PendingSignUpResource:
    """Send a new code, to the same address or to a corrected one. The last one stops working."""
    waiting = await service.send_new_code(data.sign_up_id, data.email, network, language)
    return PendingSignUpResource.of(waiting)


@router.post(
    "/confirm",
    summary="Confirm the code and create the account",
    status_code=status.HTTP_201_CREATED,
    responses=errors(WRONG_CODE | NO_SIGN_UP | EMAIL_IN_USE | INVALID | TOO_MANY),
)
async def confirm_sign_up(
    data: ConfirmSignUpRequest,
    device: DeviceDep,
    network: NetworkDep,
    service: SignUpServiceDep,
    cookies: SessionCookiesDep,
    response: Response,
) -> SignedInResource:
    """Confirm the email address of a sign-up. This creates the account and signs it in."""
    opened = await service.confirm(data.sign_up_id, data.code, device, network)
    cookies.keep(response, opened)
    return SignedInResource.of(opened)
