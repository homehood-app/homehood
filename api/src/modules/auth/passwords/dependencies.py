from typing import Annotated

from fastapi import Depends

from src.core.database.session import SessionDep
from src.modules.accounts.dependencies import AccountsServiceDep
from src.modules.auth.passwords.service import PasswordsService
from src.modules.rate_limits.dependencies import RateLimitsServiceDep


def get_passwords_service(
    session: SessionDep, accounts: AccountsServiceDep, rate_limits: RateLimitsServiceDep
) -> PasswordsService:
    return PasswordsService(session, accounts=accounts, rate_limits=rate_limits)


PasswordsServiceDep = Annotated[PasswordsService, Depends(get_passwords_service)]
