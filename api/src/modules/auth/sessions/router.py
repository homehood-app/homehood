from uuid import UUID

from fastapi import APIRouter, Response, status

from src.core.errors.contract import INVALID, SIGNED_OUT, TOO_MANY, errors
from src.core.network import NetworkDep
from src.modules.auth.sessions.dependencies import (
    CurrentAccountDep,
    DeviceDep,
    SessionCookiesDep,
    SessionsServiceDep,
    SignedInDep,
)
from src.modules.auth.sessions.exceptions import SessionEndedError
from src.modules.auth.sessions.requests import SignInRequest
from src.modules.auth.sessions.resources import DeviceResource, SignedInResource

router = APIRouter(prefix="/sessions", tags=["Sessions"])


@router.post(
    "",
    summary="Sign in",
    status_code=status.HTTP_201_CREATED,
    responses=errors({401: "The email address or the password is wrong."} | INVALID | TOO_MANY),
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
    responses=errors({401: "The device is signed out of the account."} | INVALID),
)
async def refresh_session(
    session_id: UUID,
    device: DeviceDep,
    service: SessionsServiceDep,
    cookies: SessionCookiesDep,
    response: Response,
) -> SignedInResource:
    """Get a new access token, with the cookie that signing in left on this device."""
    refresh_token = device.refresh_tokens.get(session_id)
    if refresh_token is None:
        raise SessionEndedError
    try:
        opened = await service.refresh(session_id, refresh_token)
    except SessionEndedError as error:
        # The cookie is no longer good for anything.
        cookies.delete(response, session_id)
        error.headers["set-cookie"] = response.headers["set-cookie"]
        raise
    cookies.keep(response, opened)
    return SignedInResource.of(opened)


@router.get("", summary="List the devices signed in", responses=errors(SIGNED_OUT))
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
    responses=errors(SIGNED_OUT),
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
    responses=errors(SIGNED_OUT),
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
    responses=errors(SIGNED_OUT | {404: "No such device is signed in to the account."} | INVALID),
)
async def sign_out_device(
    session_id: UUID, account: CurrentAccountDep, service: SessionsServiceDep
) -> None:
    """Sign another device out of the account, such as a phone that was lost."""
    await service.end(account.id, session_id)
