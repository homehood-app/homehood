from typing import Annotated

from fastapi import Depends

from src.core.database.session import SessionDep
from src.modules.rate_limits.service import RateLimitsService


def get_rate_limits_service(session: SessionDep) -> RateLimitsService:
    return RateLimitsService(session)


RateLimitsServiceDep = Annotated[RateLimitsService, Depends(get_rate_limits_service)]
