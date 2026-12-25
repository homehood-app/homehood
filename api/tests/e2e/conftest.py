from collections.abc import AsyncIterator
from typing import Protocol

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from sqlmodel import delete

from src.core.config import settings
from src.core.database.session import async_session_factory
from src.integrations.email.client import EmailClient
from src.integrations.email.dependencies import get_email_client
from src.modules.accounts.entities import Account
from src.modules.auth.sign_up.entities import PendingSignUp
from src.modules.rate_limits.entities import RateLimit
from tests.e2e.helpers import Inbox


class NewDevice(Protocol):
    def __call__(self, ip: str = "127.0.0.1") -> AsyncClient: ...


@pytest.fixture
def inbox(app: FastAPI, client: AsyncClient, monkeypatch: pytest.MonkeyPatch) -> Inbox:
    """Make the installation send email, which turns confirmation on, and keep what it sends."""
    inbox = Inbox()
    monkeypatch.setattr(settings, "email_provider", "smtp")
    app.dependency_overrides[get_email_client] = lambda: EmailClient(
        provider=inbox, sender="Homehood <homehood@example.com>"
    )
    return inbox


@pytest.fixture
async def new_device(app: FastAPI, client: AsyncClient) -> AsyncIterator[NewDevice]:
    """Make clients that share the database of `client`, but not its cookies."""
    devices: list[AsyncClient] = []

    def create(ip: str = "127.0.0.1") -> AsyncClient:
        transport = ASGITransport(app=app, client=(ip, 50000))
        devices.append(AsyncClient(transport=transport, base_url="https://test"))
        return devices[-1]

    yield create
    for device in devices:
        await device.aclose()


@pytest.fixture
async def parallel_client(app: FastAPI) -> AsyncIterator[AsyncClient]:
    """A client whose requests each have their own database session, as they do in production.

    What they save is really saved, so it is erased at the end.
    """
    async with AsyncClient(transport=ASGITransport(app=app), base_url="https://test") as client:
        yield client
    app.dependency_overrides.clear()
    async with async_session_factory() as session:
        await session.exec(delete(Account))
        await session.exec(delete(PendingSignUp))
        await session.exec(delete(RateLimit))
        await session.commit()
