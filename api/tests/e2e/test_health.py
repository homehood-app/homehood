from collections.abc import AsyncIterator

import pytest
from fastapi import FastAPI
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import create_async_engine
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.config import settings
from src.core.database.session import get_session


@pytest.fixture
async def unreachable_database(app: FastAPI, client: AsyncClient) -> AsyncIterator[None]:
    """Point the API at a port where no database listens."""
    engine = create_async_engine(settings.database_url.set(port=1))
    async with AsyncSession(engine) as session:
        app.dependency_overrides[get_session] = lambda: session
        yield
    await engine.dispose()


async def test_health_reports_ok(client: AsyncClient) -> None:
    response = await client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


async def test_readiness_reports_ok(client: AsyncClient) -> None:
    response = await client.get("/health/ready")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


@pytest.mark.usefixtures("unreachable_database")
async def test_readiness_fails_when_the_database_is_unreachable(client: AsyncClient) -> None:
    response = await client.get("/health/ready")

    assert response.status_code == 503
    assert response.json() == {
        "error": {
            "code": "service_unavailable",
            "message": "The database is not reachable.",
            "details": None,
        }
    }


@pytest.mark.usefixtures("unreachable_database")
async def test_health_does_not_need_the_database(client: AsyncClient) -> None:
    response = await client.get("/health")

    assert response.status_code == 200
