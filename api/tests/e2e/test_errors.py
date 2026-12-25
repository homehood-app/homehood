from collections.abc import AsyncIterator
from datetime import timedelta

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from pydantic import BaseModel, Field

from src.core.errors.exceptions import UnauthorizedError
from src.core.errors.handlers import register_exception_handlers
from src.modules.rate_limits.exceptions import TooManyAttemptsError

PORTUGUESE = {"Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8"}


class Person(BaseModel):
    name: str = Field(min_length=2, max_length=5)


@pytest.fixture
async def failing_client() -> AsyncIterator[AsyncClient]:
    """A client for an API whose routes fail in different ways."""
    app = FastAPI()
    register_exception_handlers(app)

    @app.get("/private")
    async def private() -> None:
        raise UnauthorizedError

    @app.get("/broken")
    async def broken() -> None:
        raise RuntimeError("a secret of ours")

    @app.get("/busy")
    async def busy() -> None:
        raise TooManyAttemptsError(timedelta(minutes=5))

    @app.post("/people")
    async def add_person(person: Person) -> None: ...

    transport = ASGITransport(app=app, raise_app_exceptions=False)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        yield client


@pytest.mark.parametrize(
    ("header", "language", "message"),
    [
        ("pt-BR,pt;q=0.9,en;q=0.8", "pt", "Entre na sua conta para continuar."),
        ("en-US", "en", "Authentication is required."),
        ("fr", "en", "Authentication is required."),
    ],
)
async def test_an_error_is_in_the_language_of_the_person(
    failing_client: AsyncClient, header: str, language: str, message: str
) -> None:
    response = await failing_client.get("/private", headers={"Accept-Language": header})

    assert response.json()["error"] == {"code": "unauthorized", "message": message, "details": None}
    assert response.headers["Content-Language"] == language
    assert response.headers["Vary"] == "Accept-Language"


async def test_an_address_that_does_not_exist_answers_like_every_error(
    client: AsyncClient,
) -> None:
    response = await client.get("/nowhere", headers=PORTUGUESE)

    assert response.status_code == 404
    assert response.json() == {
        "error": {
            "code": "not_found",
            "message": "Não encontramos o que você procura.",
            "details": None,
        }
    }


async def test_a_method_that_is_not_accepted_says_which_are(client: AsyncClient) -> None:
    response = await client.put("/health", headers=PORTUGUESE)

    assert response.status_code == 405
    assert response.json()["error"]["code"] == "method_not_allowed"
    assert response.headers["Allow"] == "GET"
    assert response.headers["Content-Language"] == "pt"


@pytest.mark.parametrize(
    ("name", "message"),
    [
        (None, "Isso precisa ser um texto."),
        ("s", "Use pelo menos 2 caracteres."),
        ("secret", "Use no máximo 5 caracteres."),
    ],
)
async def test_a_wrong_field_is_explained_without_repeating_it(
    failing_client: AsyncClient, name: str | None, message: str
) -> None:
    response = await failing_client.post("/people", json={"name": name}, headers=PORTUGUESE)

    assert response.status_code == 422
    error = response.json()["error"]
    assert error["message"] == "Alguns campos não estão certos."
    assert [(detail["field"], detail["message"]) for detail in error["details"]] == [
        ("name", message)
    ]
    assert "secret" not in response.text


@pytest.mark.parametrize(
    ("content", "status", "message"),
    [
        (b"{", 422, "O corpo do pedido precisa ser um objeto JSON válido."),
        (b"[]", 422, "O corpo do pedido precisa ser um objeto JSON válido."),
        (b"\xff", 400, "Não conseguimos entender esse pedido."),
    ],
)
async def test_a_body_that_cannot_be_read_is_explained(
    failing_client: AsyncClient, content: bytes, status: int, message: str
) -> None:
    response = await failing_client.post(
        "/people", content=content, headers={**PORTUGUESE, "Content-Type": "application/json"}
    )

    assert response.status_code == status
    error = response.json()["error"]
    assert message == (error["details"][0]["message"] if error["details"] else error["message"])


async def test_an_unexpected_error_tells_nothing_about_itself(failing_client: AsyncClient) -> None:
    response = await failing_client.get("/broken", headers=PORTUGUESE)

    assert response.status_code == 500
    assert response.json()["error"] == {
        "code": "internal_error",
        "message": "Algo deu errado do nosso lado. Tente de novo daqui a pouco.",
        "details": None,
    }


async def test_an_error_can_have_headers_of_its_own(failing_client: AsyncClient) -> None:
    response = await failing_client.get("/busy", headers=PORTUGUESE)

    assert response.headers["Retry-After"] == "300"
    assert response.headers["Content-Language"] == "pt"
    assert response.json()["error"]["message"].endswith("em 5 minutos.")
