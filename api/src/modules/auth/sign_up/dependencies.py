from typing import Annotated

from fastapi import Depends

from src.core.config import settings
from src.core.database.session import SessionDep
from src.modules.accounts.dependencies import AccountsServiceDep
from src.modules.auth.confirmation_codes.dependencies import ConfirmationCodesServiceDep
from src.modules.auth.sessions.dependencies import SessionsServiceDep
from src.modules.auth.sign_up.service import SignUpService
from src.modules.rate_limits.dependencies import RateLimitsServiceDep


def get_sign_up_service(
    session: SessionDep,
    accounts: AccountsServiceDep,
    sessions: SessionsServiceDep,
    codes: ConfirmationCodesServiceDep,
    rate_limits: RateLimitsServiceDep,
) -> SignUpService:
    return SignUpService(
        session,
        accounts=accounts,
        sessions=sessions,
        codes=codes,
        rate_limits=rate_limits,
        settings=settings,
    )


SignUpServiceDep = Annotated[SignUpService, Depends(get_sign_up_service)]
