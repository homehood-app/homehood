import os

# Must run before any `src` import: settings are read once, at import time.
os.environ["ENVIRONMENT"] = "test"
# The tests only ever use the _test database, never the development one.
os.environ["POSTGRES_DB"] = (
    os.environ.get("POSTGRES_DB", "homehood").removesuffix("_test") + "_test"
)
os.environ["AUTH_SECRET"] = "a-secret-that-only-the-tests-use-0123456789"
os.environ["SESSION_COOKIE_SECURE"] = "true"
# The tests never send real email. Empty rather than removed, so api/.env cannot set them either.
os.environ["EMAIL_PROVIDER"] = ""
os.environ["EMAIL_FROM"] = ""
os.environ["EMAIL_CONFIRMATION"] = ""
os.environ["SMTP_HOST"] = ""
os.environ["SMTP_USERNAME"] = ""
os.environ["SMTP_PASSWORD"] = ""

from collections.abc import AsyncIterator

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.database.engine import engine
from src.core.database.session import get_session
from src.main import create_app
from src.migrate import run_migrations


@pytest.fixture(scope="session", autouse=True)
def _migrate_test_database() -> None:
    """Bring the test database up to date once per run."""
    run_migrations()


@pytest.fixture(scope="session")
async def app() -> AsyncIterator[FastAPI]:
    app = create_app()
    async with app.router.lifespan_context(app):
        yield app


@pytest.fixture
async def session() -> AsyncIterator[AsyncSession]:
    """A session whose work is undone after the test, even what the code under test commits.

    Each commit only releases a savepoint inside an outer transaction, which is rolled back.
    """
    async with engine.connect() as connection:
        transaction = await connection.begin()
        async with AsyncSession(
            bind=connection,
            expire_on_commit=False,
            join_transaction_mode="create_savepoint",
        ) as session:
            yield session
        await transaction.rollback()


@pytest.fixture
async def client(app: FastAPI, session: AsyncSession) -> AsyncIterator[AsyncClient]:
    """An HTTP client for the API, sharing the test's session."""
    app.dependency_overrides[get_session] = lambda: session
    # https, because the session cookies are only sent over it.
    async with AsyncClient(transport=ASGITransport(app=app), base_url="https://test") as client:
        yield client
    app.dependency_overrides.clear()
