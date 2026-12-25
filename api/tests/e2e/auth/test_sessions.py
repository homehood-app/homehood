from datetime import timedelta
from uuid import uuid7

import jwt
import pytest
from httpx import AsyncClient

from src.core.clock import utc_now
from src.core.config import settings
from tests.e2e.helpers import (
    error_code,
    get_account,
    sign_up,
)


def cookie_name(signed_in: dict) -> str:
    return f"__Host-homehood-session-{signed_in['session_id']}"


# --- The cookie ---


async def test_the_cookie_is_out_of_reach_of_scripts_and_other_sites(client: AsyncClient) -> None:
    response = await sign_up(client)

    header = response.headers["set-cookie"]
    name, _, attributes = header.partition("=")
    assert name == cookie_name(response.json())
    parts = {part.strip().lower() for part in attributes.split(";")[1:]}
    assert {"httponly", "secure", "samesite=strict", "path=/", "max-age=34560000"} <= parts
    assert not any(part.startswith("domain") for part in parts)
    # The refresh token is only in the cookie.
    assert client.cookies[name] not in response.text


async def test_a_home_network_can_do_without_https(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(settings, "session_cookie_secure", False)

    header = (await sign_up(client)).headers["set-cookie"]

    # Browsers refuse a __Host- cookie that is not secure.
    assert header.startswith("homehood-session-")
    assert "secure" not in header.lower()


async def test_several_accounts_stay_signed_in_on_one_device(client: AsyncClient) -> None:
    ana = (await sign_up(client)).json()
    eva = (await sign_up(client, name="Eva", email="eva@example.com")).json()

    assert len(client.cookies) == 2
    for signed_in in (ana, eva):
        assert cookie_name(signed_in) in client.cookies


# --- Access tokens ---


async def test_a_request_without_a_token_is_refused(client: AsyncClient) -> None:
    response = await client.get("/account")

    assert response.status_code == 401
    assert error_code(response) == "unauthorized"


async def test_a_token_that_was_changed_or_is_not_ours_is_refused(client: AsyncClient) -> None:
    signed_in = (await sign_up(client)).json()
    claims = jwt.decode(signed_in["access_token"], options={"verify_signature": False})
    header, _, signature = signed_in["access_token"].split(".")
    changed = jwt.encode({**claims, "sub": str(uuid7())}, "x" * 32).split(".")[1]
    secret = settings.auth_secret.get_secret_value()
    past = utc_now() - timedelta(seconds=1)

    tokens = {
        "changed": f"{header}.{changed}.{signature}",
        "signed with another secret": jwt.encode(claims, "x" * 32),
        "not signed": jwt.encode(claims, None, algorithm="none"),
        "another algorithm": jwt.encode(claims, secret * 2, algorithm="HS512"),
        "expired": jwt.encode({**claims, "exp": past}, secret),
        "without an end": jwt.encode({k: v for k, v in claims.items() if k != "exp"}, secret),
        "of another account": jwt.encode({**claims, "sub": str(uuid7())}, secret),
        "with an id that is not one": jwt.encode({**claims, "sid": "x"}, secret),
        "not a token": "x",
    }
    for what, token in tokens.items():
        response = await get_account(client, {"access_token": token})
        assert response.status_code == 401, what

    assert (await get_account(client, {"access_token": jwt.encode(claims, secret)})).is_success
