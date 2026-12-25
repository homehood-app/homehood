import asyncio

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.errors.exceptions import ServiceUnavailableError
from src.core.logging import get_logger

# Whoever polls readiness needs an answer soon, even when the database hangs.
DATABASE_TIMEOUT_SECONDS = 5

logger = get_logger(__name__)


class HealthService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def check_readiness(self) -> None:
        """Raise ServiceUnavailableError when the API cannot reach its database."""
        try:
            async with asyncio.timeout(DATABASE_TIMEOUT_SECONDS):
                await self.session.exec(select(1))
        # The driver, SQLAlchemy and the network each raise their own errors, and any of
        # them means the same thing here.
        except Exception as error:
            logger.warning("The database is not reachable: %r", error)
            raise ServiceUnavailableError("The database is not reachable.") from error
