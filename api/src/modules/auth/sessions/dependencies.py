from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from src.core.config import settings
from src.core.database.session import SessionDep
from src.core.errors.exceptions import UnauthorizedError
from src.modules.accounts.dependencies import AccountsServiceDep
from src.modules.accounts.entities import Account
from src.modules.auth.sessions.cookies import SessionCookies
from src.modules.auth.sessions.service import Device, SessionsService, SignedIn
from src.modules.rate_limits.dependencies import RateLimitsServiceDep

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


def get_sessions_service(
    session: SessionDep, accounts: AccountsServiceDep, rate_limits: RateLimitsServiceDep
) -> SessionsService:
    return SessionsService(session, accounts=accounts, rate_limits=rate_limits)


SessionsServiceDep = Annotated[SessionsService, Depends(get_sessions_service)]


async def get_signed_in(
    service: SessionsServiceDep,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(access_token)],
) -> SignedIn:
    signed_in = await service.authenticate(credentials.credentials) if credentials else None
    if signed_in is None:
        raise UnauthorizedError
    return signed_in


SignedInDep = Annotated[SignedIn, Depends(get_signed_in)]


def get_current_account(signed_in: SignedInDep) -> Account:
    return signed_in.account


# What the routes of every module ask for to know whose request it is.
CurrentAccountDep = Annotated[Account, Depends(get_current_account)]
