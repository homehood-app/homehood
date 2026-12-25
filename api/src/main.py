"""API entrypoint: `fastapi dev src/main.py`, or `uvicorn src.main:app`."""

from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.routing import APIRoute

from src.core.config import settings
from src.core.database.engine import engine
from src.core.errors.handlers import register_exception_handlers
from src.core.i18n.catalogs import load_catalogs
from src.core.logging import setup_logging
from src.modules.accounts.router import router as accounts_router
from src.modules.auth.email_confirmation.router import router as email_confirmation_router
from src.modules.auth.pin_setup.router import router as pin_setup_router
from src.modules.auth.sessions.router import router as sessions_router
from src.modules.auth.sign_up.router import router as sign_up_router
from src.modules.health.router import router as health_router

# What is true for every route.
DESCRIPTION = """
Every error has the same body, with a `code` to decide by and a `message` to show to the person.

Send `Accept-Language` to choose the language of the messages and of the emails: English (`en`) or
Portuguese (`pt`). Without it, or with others, they are in English.
""".strip()

# The groups of the contract, one per router, in the order the docs show them.
TAGS = [
    {"name": "Sign-up", "description": "Create an account and confirm its email address."},
    {
        "name": "Sessions",
        "description": "Sign in and out, switch accounts, and manage the devices signed in.",
    },
    {"name": "PIN", "description": "Protect the account in use with a PIN, on this device."},
    {"name": "Account", "description": "The account in use."},
    {
        "name": "Email confirmation",
        "description": "Confirm the address of an account that already exists.",
    },
    {"name": "Health", "description": "Whether the API is running."},
]


def operation_id(route: APIRoute) -> str:
    """Name each operation after its route function, so the contract reads `get_health`."""
    return route.name


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncGenerator[None]:
    yield
    await engine.dispose()


def create_app() -> FastAPI:
    setup_logging()
    load_catalogs()

    app = FastAPI(
        title=settings.app_name,
        description=DESCRIPTION,
        debug=settings.debug,
        generate_unique_id_function=operation_id,
        lifespan=lifespan,
        openapi_tags=TAGS,
    )
    register_exception_handlers(app)

    app.include_router(sign_up_router)
    app.include_router(sessions_router)
    app.include_router(pin_setup_router)
    app.include_router(accounts_router)
    app.include_router(email_confirmation_router)
    app.include_router(health_router)

    return app


app = create_app()
