import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from src.core.errors.exceptions import UnauthorizedError
from src.core.errors.handlers import register_exception_handlers


@pytest.mark.parametrize(
    ("header", "language", "message"),
    [
        ("pt-BR,pt;q=0.9,en;q=0.8", "pt", "Entre na sua conta para continuar."),
        ("en-US", "en", "Authentication is required."),
        ("fr", "en", "Authentication is required."),
    ],
)
async def test_an_error_is_in_the_language_of_the_person(
    header: str, language: str, message: str
) -> None:
    app = FastAPI()
    register_exception_handlers(app)

    @app.get("/private")
    async def private() -> None:
        raise UnauthorizedError

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/private", headers={"Accept-Language": header})

    assert response.json()["error"] == {"code": "unauthorized", "message": message, "details": None}
    assert response.headers["Content-Language"] == language
    assert response.headers["Vary"] == "Accept-Language"
