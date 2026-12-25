from datetime import timedelta

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from src.core.errors.handlers import register_exception_handlers
from src.modules.rate_limits.exceptions import TooManyAttemptsError
from tests.e2e.helpers import sign_up

PORTUGUESE = {"Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8"}


@pytest.mark.parametrize(
    ("header", "language", "message"),
    [
        ("pt-BR,pt;q=0.9,en;q=0.8", "pt", "O e-mail ou a senha está errado."),
        ("en-US", "en", "The email or the password is wrong."),
        ("fr", "en", "The email or the password is wrong."),
    ],
)
async def test_an_error_is_in_the_language_of_the_person(
    client: AsyncClient, header: str, language: str, message: str
) -> None:
    response = await client.post(
        "/sessions",
        json={"email": "nobody@example.com", "password": "x"},
        headers={"Accept-Language": header},
    )

    error = response.json()["error"]
    assert error["code"] == "wrong_credentials"
    assert error["message"].startswith(message)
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
    ("changes", "field", "message"),
    [
        ({"name": None}, "name", "Isso precisa ser um texto."),
        ({"name": " "}, "name", "Use pelo menos 1 caractere."),
        ({"name": "x" * 101}, "name", "Use no máximo 100 caracteres."),
        ({"name": "secret\u0000"}, "name", "Esse valor não é válido."),
        ({"email": "secret"}, "email", "Esse valor não é válido."),
        ({"password": "secret"}, "password", "Use pelo menos 8 caracteres."),
    ],
)
async def test_a_wrong_field_is_explained_without_repeating_it(
    client: AsyncClient, changes: dict[str, str | None], field: str, message: str
) -> None:
    client.headers.update(PORTUGUESE)

    response = await sign_up(client, **changes)

    assert response.status_code == 422
    error = response.json()["error"]
    assert error["message"] == "Alguns campos não estão certos."
    assert [(detail["field"], detail["message"]) for detail in error["details"]] == [
        (field, message)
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
    client: AsyncClient, content: bytes, status: int, message: str
) -> None:
    response = await client.post(
        "/sessions", content=content, headers={**PORTUGUESE, "Content-Type": "application/json"}
    )

    assert response.status_code == status
    error = response.json()["error"]
    assert message == (error["details"][0]["message"] if error["details"] else error["message"])


async def test_unexpected_errors_and_headers_of_their_own() -> None:
    app = FastAPI()
    register_exception_handlers(app)

    @app.get("/broken")
    async def broken() -> None:
        raise RuntimeError("a secret of ours")

    @app.get("/busy")
    async def busy() -> None:
        raise TooManyAttemptsError(timedelta(minutes=5))

    transport = ASGITransport(app=app, raise_app_exceptions=False)
    async with AsyncClient(
        transport=transport, base_url="https://test", headers=PORTUGUESE
    ) as client:
        response = await client.get("/broken")
        assert response.status_code == 500
        assert response.json()["error"] == {
            "code": "internal_error",
            "message": "Algo deu errado do nosso lado. Tente de novo daqui a pouco.",
            "details": None,
        }

        response = await client.get("/busy")
        assert response.headers["Retry-After"] == "300"
        assert response.headers["Content-Language"] == "pt"
        assert response.json()["error"]["message"].endswith("em 5 minutos.")
