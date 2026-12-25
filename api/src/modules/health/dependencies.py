from typing import Annotated

from fastapi import Depends

from src.core.database.session import SessionDep
from src.modules.health.service import HealthService


def get_health_service(session: SessionDep) -> HealthService:
    return HealthService(session)


HealthServiceDep = Annotated[HealthService, Depends(get_health_service)]
