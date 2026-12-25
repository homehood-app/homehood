from uuid import UUID

from fastapi import APIRouter, Response, status

from src.core.errors.contract import errors
from src.core.errors.exceptions import InvalidRequestError
from src.core.network import NetworkDep
from src.modules.auth.pins.exceptions import WRONG_PROOF, PinRequiredError
from src.modules.auth.pins.requests import PinOrPasswordRequest
from src.modules.auth.sessions.dependencies import (
    ACCOUNT_IN_USE,
    CurrentAccountDep,
    DeviceDep,
    RefreshTokenDep,
    SessionCookiesDep,
    SessionsServiceDep,
    SignedInDep,
)
from src.modules.auth.sessions.exceptions import (
    DeviceNotFoundError,
    SessionEndedError,
    WrongCredentialsError,
)
from src.modules.auth.sessions.requests import RefreshRequest, SignInRequest
from src.modules.auth.sessions.resources import (
    AccountOnDeviceResource,
    DeviceResource,
    SignedInResource,
)
from src.modules.rate_limits.exceptions import TooManyAttemptsError

router = APIRouter(prefix="/sessions", tags=["Sessions"])


@router.post(
    "",
    summary="Sign in",
    status_code=status.HTTP_201_CREATED,
    responses=errors(WrongCredentialsError, InvalidRequestError, TooManyAttemptsError),
)
async def sign_in(
    data: SignInRequest,
    device: DeviceDep,
    network: NetworkDep,
    service: SessionsServiceDep,
    cookies: SessionCookiesDep,
    response: Response,
) -> SignedInResource:
    """Sign this device in to an account. The other accounts on it stay signed in."""
    opened = await service.sign_in(data, device, network)
    cookies.keep(response, opened)
    return SignedInResource.of(opened)


@router.post(
    "/{session_id}/refresh",
    summary="Get a new access token",
    responses=errors(SessionEndedError, PinRequiredError, InvalidRequestError),
)
async def refresh_session(
    session_id: UUID,
    refresh_token: RefreshTokenDep,
    service: SessionsServiceDep,
    cookies: SessionCookiesDep,
    response: Response,
    data: RefreshRequest | None = None,
) -> SignedInResource:
    """Get a new access token, with the cookie that signing in left on this device.

    When the account has a PIN on this device, it also takes the key it was opened with.
    """
    pin_key = data.pin_key.get_secret_value() if data and data.pin_key else None
    with cookies.delete_if_ended(session_id):
        opened = await service.refresh(session_id, refresh_token, pin_key)
    cookies.keep(response, opened)
    return SignedInResource.of(opened)


@router.post(
    "/{session_id}/open",
    summary="Open an account that has a PIN",
    responses=errors(*WRONG_PROOF, SessionEndedError, InvalidRequestError, TooManyAttemptsError),
)
async def open_session(
    session_id: UUID,
    data: PinOrPasswordRequest,
    refresh_token: RefreshTokenDep,
    network: NetworkDep,
    service: SessionsServiceDep,
    cookies: SessionCookiesDep,
    response: Response,
) -> SignedInResource:
    """Open an account signed in on this device, with its PIN or its password.

    It stays open until it is closed, or for 5 minutes after the person last used it.
    """
    with cookies.delete_if_ended(session_id):
        opened = await service.open(session_id, refresh_token, data, network)
    cookies.keep(response, opened)
    return SignedInResource.of(opened)


@router.post(
    "/{session_id}/close",
    summary="Close an account that has a PIN",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=errors(SessionEndedError, InvalidRequestError),
)
async def close_session(
    session_id: UUID,
    refresh_token: RefreshTokenDep,
    service: SessionsServiceDep,
    cookies: SessionCookiesDep,
) -> None:
    """Ask for the PIN again, in every tab. The account stays signed in on this device.

    Call it when another account comes into use, and when the person stops using this one. It
    changes nothing when the account has no PIN here, or is closed already.
    """
    with cookies.delete_if_ended(session_id):
        await service.close(session_id, refresh_token)


@router.post(
    "/current/activity",
    summary="Say that the person is using the account",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=errors(*ACCOUNT_IN_USE),
)
async def report_activity(signed_in: SignedInDep, service: SessionsServiceDep) -> None:
    """Keep an account that has a PIN open for 5 more minutes.

    No other request does it, because pages make requests on their own. Call it at most once a
    minute, and only when the person did something since the last time.
    """
    await service.keep_open(signed_in)


@router.get("/on-this-device", summary="List the accounts signed in on this device")
async def list_accounts_on_device(
    device: DeviceDep, service: SessionsServiceDep, cookies: SessionCookiesDep, response: Response
) -> list[AccountOnDeviceResource]:
    """List the accounts that somebody holding this device can switch to, by its cookies.

    It needs no access token and replaces no cookie. The cookies of sessions that ended go away.
    """
    accounts, ended = await service.list_on_device(device)
    for session_id in ended:
        cookies.delete(response, session_id)
    # The answer depends on the cookies, and names people.
    response.headers["Cache-Control"] = "no-store"
    return [AccountOnDeviceResource.of(account) for account in accounts]


@router.get("", summary="List the devices signed in", responses=errors(*ACCOUNT_IN_USE))
async def list_devices(signed_in: SignedInDep, service: SessionsServiceDep) -> list[DeviceResource]:
    """List the devices signed in to the account, the last used first."""
    return [
        DeviceResource.of(session, current_id=signed_in.session.id)
        for session in await service.list_devices(signed_in.account.id)
    ]


@router.delete(
    "",
    summary="Sign out of every device",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=errors(*ACCOUNT_IN_USE),
)
async def sign_out_everywhere(
    signed_in: SignedInDep,
    service: SessionsServiceDep,
    cookies: SessionCookiesDep,
    response: Response,
) -> None:
    """Sign every device out of the account, this one too. Other accounts stay signed in."""
    await service.end_all(signed_in.account.id)
    cookies.delete(response, signed_in.session.id)


# Before the route of another device, so that "current" is not read as an id.
@router.delete(
    "/current",
    summary="Sign out of this device",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=errors(*ACCOUNT_IN_USE),
)
async def sign_out(
    signed_in: SignedInDep,
    service: SessionsServiceDep,
    cookies: SessionCookiesDep,
    response: Response,
) -> None:
    """Sign this device out of the account. The other accounts on it stay signed in."""
    session_id = signed_in.session.id
    await service.end(signed_in.account.id, session_id)
    cookies.delete(response, session_id)


@router.delete(
    "/{session_id}",
    summary="Sign out of another device",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=errors(*ACCOUNT_IN_USE, DeviceNotFoundError, InvalidRequestError),
)
async def sign_out_device(
    session_id: UUID, account: CurrentAccountDep, service: SessionsServiceDep
) -> None:
    """Sign another device out of the account, such as a phone that was lost."""
    await service.end(account.id, session_id)
