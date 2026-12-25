from typing import Annotated

from fastapi import Depends

from src.core.database.session import SessionDep
from src.integrations.email.dependencies import EmailClientDep
from src.modules.auth.confirmation_codes.service import ConfirmationCodesService
from src.modules.rate_limits.dependencies import RateLimitsServiceDep


def get_confirmation_codes_service(
    session: SessionDep, rate_limits: RateLimitsServiceDep, email_client: EmailClientDep
) -> ConfirmationCodesService:
    return ConfirmationCodesService(session, rate_limits=rate_limits, email_client=email_client)


ConfirmationCodesServiceDep = Annotated[
    ConfirmationCodesService, Depends(get_confirmation_codes_service)
]
