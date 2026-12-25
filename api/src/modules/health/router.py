from fastapi import APIRouter, status

from src.core.errors.resources import ErrorResource
from src.modules.health.dependencies import HealthServiceDep
from src.modules.health.resources import HealthResource

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("", summary="Check that the API is up")
async def get_health() -> HealthResource:
    """Report that the API is up."""
    return HealthResource()


@router.get(
    "/ready",
    summary="Check that the API can serve requests",
    responses={
        status.HTTP_503_SERVICE_UNAVAILABLE: {
            "model": ErrorResource,
            "description": "The API cannot reach its database.",
        }
    },
)
async def get_readiness(service: HealthServiceDep) -> HealthResource:
    """Report that the API is ready to serve requests: it is up and reaches its database."""
    await service.check_readiness()
    return HealthResource()
