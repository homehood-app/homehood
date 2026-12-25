from typing import Annotated

from fastapi import Depends

from src.core.config import settings
from src.core.database.session import SessionDep
from src.modules.accounts.dependencies import AccountsServiceDep
from src.modules.auth.confirmation_codes.dependencies import ConfirmationCodesServiceDep
from src.modules.auth.email_confirmation.service import EmailConfirmationService
from src.modules.rate_limits.dependencies import RateLimitsServiceDep


def get_email_confirmation_service(
    session: SessionDep,
    accounts: AccountsServiceDep,
    codes: ConfirmationCodesServiceDep,
    rate_limits: RateLimitsServiceDep,
) -> EmailConfirmationService:
    return EmailConfirmationService(
        session, accounts=accounts, codes=codes, rate_limits=rate_limits, settings=settings
    )


EmailConfirmationServiceDep = Annotated[
    EmailConfirmationService, Depends(get_email_confirmation_service)
]
