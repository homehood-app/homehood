from fastapi import APIRouter

from src.modules.health.resources import HealthResource

router = APIRouter(prefix="/health", tags=["health"])


@router.get("")
async def get_health() -> HealthResource:
    """Report that the API is up."""
    return HealthResource()
