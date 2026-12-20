"""API entrypoint: `fastapi dev src/main.py`, or `uvicorn src.main:app`."""

from fastapi import FastAPI
from fastapi.routing import APIRoute

from src.core.config import settings
from src.core.exceptions import register_exception_handlers
from src.core.logging import setup_logging
from src.modules.health.router import router as health_router


def operation_id(route: APIRoute) -> str:
    """Name each operation after its route function, so the contract reads `get_health`."""
    return route.name


def create_app() -> FastAPI:
    setup_logging()

    app = FastAPI(
        title=settings.app_name,
        debug=settings.debug,
        generate_unique_id_function=operation_id,
    )
    register_exception_handlers(app)

    app.include_router(health_router)

    return app


app = create_app()
