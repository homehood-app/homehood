from typing import Annotated
from uuid import UUID

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from src.core.config import settings
from src.core.database.session import SessionDep
from src.core.errors.exceptions import UnauthorizedError
from src.modules.accounts.entities import Account
from src.modules.auth.passwords.dependencies import PasswordsServiceDep
from src.modules.auth.pins.dependencies import PinsServiceDep
from src.modules.auth.pins.exceptions import PinRequiredError
from src.modules.auth.sessions.cookies import SessionCookies
from src.modules.auth.sessions.exceptions import SessionEndedError
from src.modules.auth.sessions.service import Device, SessionsService, SignedIn

access_token = HTTPBearer(scheme_name="AccessToken", auto_error=False)


def get_session_cookies() -> SessionCookies:
    return SessionCookies(secure=settings.session_cookie_secure)


SessionCookiesDep = Annotated[SessionCookies, Depends(get_session_cookies)]


def get_device(request: Request, cookies: SessionCookiesDep) -> Device:
    return Device(
        user_agent=request.headers.get("user-agent"),
        refresh_tokens=cookies.read(request.cookies),
    )


DeviceDep = Annotated[Device, Depends(get_device)]


def get_refresh_token(session_id: UUID, device: DeviceDep) -> str:
    """Give the refresh token this device holds for the session in the path."""
    refresh_token = device.refresh_tokens.get(session_id)
    if refresh_token is None:
        raise SessionEndedError
    return refresh_token


RefreshTokenDep = Annotated[str, Depends(get_refresh_token)]


def get_sessions_service(
    session: SessionDep, passwords: PasswordsServiceDep, pins: PinsServiceDep
) -> SessionsService:
    return SessionsService(session, passwords=passwords, pins=pins)


SessionsServiceDep = Annotated[SessionsService, Depends(get_sessions_service)]


async def get_signed_in(
    service: SessionsServiceDep,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(access_token)],
) -> SignedIn:
    signed_in = await service.authenticate(credentials.credentials) if credentials else None
    if signed_in is None:
        raise UnauthorizedError
    return signed_in


# What a route that asks for SignedInDep or CurrentAccountDep can answer.
ACCOUNT_IN_USE = (UnauthorizedError, PinRequiredError)

SignedInDep = Annotated[SignedIn, Depends(get_signed_in)]


def get_current_account(signed_in: SignedInDep) -> Account:
    return signed_in.account


# What the routes of every module ask for to know whose request it is.
CurrentAccountDep = Annotated[Account, Depends(get_current_account)]
