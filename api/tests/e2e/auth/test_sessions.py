import asyncio
from datetime import timedelta
from http.cookies import SimpleCookie
from uuid import UUID, uuid7

import jwt
import pytest
from httpx import AsyncClient, Response
from sqlmodel import col, select, update
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.clock import utc_now
from src.core.config import settings
from src.core.security import passwords
from src.modules.auth.sessions.entities import DeviceSession
from tests.e2e.conftest import NewDevice
from tests.e2e.helpers import (
    EMAIL,
    bearer,
    close_account,
    error_code,
    get_account,
    refresh,
    sign_in,
    sign_up,
    sign_up_with_pin,
)


def cookie_name(signed_in: dict) -> str:
    return f"__Host-homehood-session-{signed_in['session_id']}"


async def refresh_with(device: AsyncClient, signed_in: dict, token: str) -> Response:
    """Refresh with one precise token, whatever the device holds."""
    device.cookies.clear()
    return await device.post(
        f"/sessions/{signed_in['session_id']}/refresh",
        headers={"Cookie": f"{cookie_name(signed_in)}={token}"},
    )


def token_in(response: Response, signed_in: dict) -> str:
    return SimpleCookie(response.headers["set-cookie"])[cookie_name(signed_in)].value


async def replaced_long_ago(session: AsyncSession) -> None:
    await session.exec(
        update(DeviceSession).values(refresh_token_replaced_at=utc_now() - timedelta(seconds=31))
    )


# --- Signing in ---


async def test_signing_in_reaches_the_account(client: AsyncClient, new_device: NewDevice) -> None:
    account = (await sign_up(client)).json()["account"]
    device = new_device()

    response = await sign_in(device, email="ANA@example.com")

    assert response.status_code == 201
    assert response.json()["account"] == account
    assert (await get_account(device, response.json())).json() == account


async def test_a_wrong_password_and_an_unknown_address_get_the_same_answer(
    client: AsyncClient,
) -> None:
    await sign_up(client)

    wrong_password = await sign_in(client, password="wrong")
    unknown_address = await sign_in(client, email="eva@example.com")

    assert wrong_password.status_code == unknown_address.status_code == 401
    assert wrong_password.json() == unknown_address.json()
    assert error_code(wrong_password) == "wrong_credentials"
    assert "set-cookie" not in wrong_password.headers


async def test_an_unknown_address_costs_a_password_check_too(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    checked = []

    class Hasher:
        def verify(self, password_hash: str, password: str) -> bool:
            checked.append(password_hash)
            return True

    monkeypatch.setattr(passwords, "_hasher", Hasher())

    assert (await sign_in(client)).status_code == 401
    assert len(checked) == 1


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
    for signed_in, name in ((ana, "Ana"), (eva, "Eva")):
        refreshed = await refresh(client, signed_in)
        assert refreshed.json()["account"]["name"] == name


async def test_signing_in_again_on_a_device_does_not_list_it_twice(client: AsyncClient) -> None:
    first = (await sign_up(client)).json()

    second = (await sign_in(client)).json()

    devices = (await client.get("/sessions", headers=bearer(second))).json()
    assert [device["session_id"] for device in devices] == [second["session_id"]]
    assert list(client.cookies) == [cookie_name(second)]
    assert (await get_account(client, first)).status_code == 401


async def test_a_device_cannot_end_a_session_by_naming_it(
    client: AsyncClient, new_device: NewDevice
) -> None:
    first = (await sign_up(client)).json()
    device = new_device()

    await device.post(
        "/sessions",
        json={"email": EMAIL, "password": "correct horse"},
        headers={"Cookie": f"{cookie_name(first)}=guess"},
    )

    assert (await get_account(client, first)).status_code == 200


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


# --- Refreshing ---


async def test_refreshing_replaces_the_token(client: AsyncClient, session: AsyncSession) -> None:
    signed_in = (await sign_up(client)).json()
    before = client.cookies[cookie_name(signed_in)]
    await session.exec(update(DeviceSession).values(last_used_at=utc_now() - timedelta(days=1)))

    response = await refresh(client, signed_in)

    assert response.status_code == 200
    assert response.json()["session_id"] == signed_in["session_id"]
    assert client.cookies[cookie_name(signed_in)] != before
    assert "max-age=34560000" in response.headers["set-cookie"].lower()
    assert (await get_account(client, response.json())).status_code == 200
    stored = (
        await session.exec(select(DeviceSession).execution_options(populate_existing=True))
    ).one()
    assert utc_now() - stored.last_used_at < timedelta(minutes=1)
    assert client.cookies[cookie_name(signed_in)] not in stored.refresh_token_hash


async def test_refreshing_needs_the_cookie(client: AsyncClient) -> None:
    signed_in = (await sign_up(client)).json()
    client.cookies.clear()

    response = await refresh(client, signed_in)

    assert response.status_code == 401
    assert error_code(response) == "session_ended"
    # Another site can cause this request, without the cookie: it must not erase it.
    assert "set-cookie" not in response.headers


async def test_two_tabs_refreshing_at_once_both_stay_signed_in(
    parallel_client: AsyncClient,
) -> None:
    signed_in = (await sign_up(parallel_client)).json()
    token = parallel_client.cookies[cookie_name(signed_in)]

    responses = await asyncio.gather(
        *(refresh_with(parallel_client, signed_in, token) for _ in range(4))
    )

    assert [response.status_code for response in responses] == [200] * 4
    # Only one of them replaces the cookie, or the tabs would overwrite each other's.
    new_tokens = [token_in(r, signed_in) for r in responses if "set-cookie" in r.headers]
    assert len(new_tokens) == 1
    assert (await refresh_with(parallel_client, signed_in, new_tokens[0])).status_code == 200


async def test_a_device_that_never_got_the_new_token_stays_signed_in(
    client: AsyncClient, session: AsyncSession
) -> None:
    signed_in = (await sign_up(client)).json()
    old = client.cookies[cookie_name(signed_in)]

    # Twice in a row, because the answer can be lost again.
    for _ in range(2):
        await refresh_with(client, signed_in, old)
        await replaced_long_ago(session)

    response = await refresh_with(client, signed_in, old)

    assert response.status_code == 200
    assert (await refresh_with(client, signed_in, token_in(response, signed_in))).status_code == 200


async def test_a_copied_token_ends_the_session_when_both_use_it(
    client: AsyncClient, session: AsyncSession
) -> None:
    signed_in = (await sign_up(client)).json()
    copied = client.cookies[cookie_name(signed_in)]
    current = token_in(await refresh_with(client, signed_in, copied), signed_in)
    await replaced_long_ago(session)
    # It looks like a lost answer, so the copy works once...
    thief = await refresh_with(client, signed_in, copied)
    assert thief.status_code == 200

    # ...until the real device comes back with the token it did get.
    response = await refresh_with(client, signed_in, current)

    assert response.status_code == 401
    assert error_code(response) == "session_ended"
    assert "max-age=0" in response.headers["set-cookie"].lower()
    assert (await get_account(client, thief.json())).status_code == 401
    assert (await session.exec(select(DeviceSession))).all() == []


async def test_a_token_from_two_refreshes_ago_ends_the_session(client: AsyncClient) -> None:
    signed_in = (await sign_up(client)).json()
    oldest = client.cookies[cookie_name(signed_in)]
    await refresh(client, signed_in)
    await refresh(client, signed_in)

    assert (await refresh_with(client, signed_in, oldest)).status_code == 401
    assert (await get_account(client, signed_in)).status_code == 401


# --- Devices and signing out ---


async def test_the_devices_of_an_account_are_listed(
    client: AsyncClient, new_device: NewDevice, session: AsyncSession
) -> None:
    phone = (await sign_up(client)).json()
    await sign_up(new_device(), email="eva@example.com")
    laptop_client = new_device()
    laptop_client.headers["User-Agent"] = "Laptop " + "x" * 600
    laptop = (await sign_in(laptop_client)).json()
    await session.exec(
        update(DeviceSession)
        .where(col(DeviceSession.id) == UUID(phone["session_id"]))
        .values(last_used_at=utc_now() - timedelta(days=1))
    )

    response = await laptop_client.get("/sessions", headers=bearer(laptop))

    devices = response.json()
    assert [device["session_id"] for device in devices] == [
        laptop["session_id"],
        phone["session_id"],
    ]
    assert [device["is_current"] for device in devices] == [True, False]
    assert devices[0]["user_agent"].startswith("Laptop")
    assert devices[1]["last_used_at"] < devices[0]["last_used_at"]


async def test_signing_out_leaves_the_other_accounts_and_devices(
    client: AsyncClient, new_device: NewDevice
) -> None:
    ana = (await sign_up(client)).json()
    eva = (await sign_up(client, email="eva@example.com")).json()
    other_device = new_device()
    ana_elsewhere = (await sign_in(other_device)).json()

    response = await client.delete("/sessions/current", headers=bearer(ana))

    assert response.status_code == 204
    assert list(client.cookies) == [cookie_name(eva)]
    # At once, though the access token has minutes left.
    assert (await get_account(client, ana)).status_code == 401
    assert (await refresh(client, ana)).status_code == 401
    assert (await refresh(client, eva)).status_code == 200
    assert (await get_account(other_device, ana_elsewhere)).status_code == 200


async def test_another_device_can_be_signed_out(client: AsyncClient, new_device: NewDevice) -> None:
    here = (await sign_up(client)).json()
    lost_phone = new_device()
    there = (await sign_in(lost_phone)).json()

    response = await client.delete(f"/sessions/{there['session_id']}", headers=bearer(here))

    assert response.status_code == 204
    assert (await get_account(lost_phone, there)).status_code == 401
    assert (await refresh(lost_phone, there)).status_code == 401
    assert (await get_account(client, here)).status_code == 200


async def test_signing_out_everywhere_leaves_the_other_accounts(
    client: AsyncClient, new_device: NewDevice
) -> None:
    ana = (await sign_up(client)).json()
    eva = (await sign_up(client, email="eva@example.com")).json()
    other_device = new_device()
    ana_elsewhere = (await sign_in(other_device)).json()

    response = await client.delete("/sessions", headers=bearer(ana))

    assert response.status_code == 204
    assert list(client.cookies) == [cookie_name(eva)]
    for device, signed_in in ((client, ana), (other_device, ana_elsewhere)):
        assert (await get_account(device, signed_in)).status_code == 401
        assert (await refresh(device, signed_in)).status_code == 401
    assert (await get_account(client, eva)).status_code == 200


async def test_the_devices_of_somebody_else_cannot_be_signed_out(
    client: AsyncClient, new_device: NewDevice
) -> None:
    ana = (await sign_up(client)).json()
    other_device = new_device()
    eva = (await sign_up(other_device, email="eva@example.com")).json()

    response = await client.delete(f"/sessions/{eva['session_id']}", headers=bearer(ana))

    assert response.status_code == 404
    assert error_code(response) == "device_not_found"
    assert (await get_account(other_device, eva)).status_code == 200


# --- The accounts on the device ---


async def test_the_accounts_on_a_device_are_listed(
    client: AsyncClient, new_device: NewDevice
) -> None:
    ana = (await sign_up(client)).json()
    eva = await sign_up_with_pin(client, name="Eva", email="eva@example.com")
    bia = await sign_up_with_pin(client, name="Bia", email="bia@example.com")
    await close_account(client, bia)
    await sign_up(new_device(), name="Léo", email="leo@example.com")
    before = dict(client.cookies)

    response = await client.get("/sessions/on-this-device")

    assert response.status_code == 200
    expected = [
        (ana, "Ana", "ana@example.com", False, True),
        (eva, "Eva", "eva@example.com", True, True),
        (bia, "Bia", "bia@example.com", True, False),
    ]
    assert response.json() == [
        {
            "session_id": signed_in["session_id"],
            "account_id": signed_in["account"]["id"],
            "name": name,
            "email": email,
            "has_pin": has_pin,
            "is_open": is_open,
        }
        for signed_in, name, email, has_pin, is_open in expected
    ]
    # Nothing was replaced or erased, and no proxy may keep the answer.
    assert "set-cookie" not in response.headers
    assert dict(client.cookies) == before
    assert response.headers["cache-control"] == "no-store"


async def test_listing_the_accounts_erases_the_cookies_of_sessions_that_ended(
    client: AsyncClient, new_device: NewDevice
) -> None:
    ana = (await sign_up(client)).json()
    eva = (await sign_up(client, name="Eva", email="eva@example.com")).json()
    phone = new_device()
    on_phone = (await sign_in(phone)).json()
    await phone.delete(f"/sessions/{ana['session_id']}", headers=bearer(on_phone))

    response = await client.get("/sessions/on-this-device")

    assert [account["name"] for account in response.json()] == ["Eva"]
    assert list(client.cookies) == [cookie_name(eva)]


async def test_a_session_is_not_listed_for_whoever_only_knows_its_id(
    client: AsyncClient, new_device: NewDevice
) -> None:
    ana = (await sign_up(client)).json()

    response = await new_device().get(
        "/sessions/on-this-device", headers={"Cookie": f"{cookie_name(ana)}=guess"}
    )

    assert response.json() == []
    # Not erased: another tab may have just replaced the token. Refreshing decides.
    assert "set-cookie" not in response.headers
    assert (await refresh(client, ana)).status_code == 200


async def test_a_device_without_accounts_lists_none(client: AsyncClient) -> None:
    response = await client.get("/sessions/on-this-device")

    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("GET", "/account"),
        ("GET", "/sessions"),
        ("DELETE", "/sessions"),
        ("DELETE", "/sessions/current"),
        ("DELETE", "/sessions/0198c0de-0000-7000-8000-000000000000"),
        ("POST", "/sessions/current/activity"),
        ("POST", "/sessions/current/pin"),
        ("PUT", "/sessions/current/pin"),
        ("POST", "/sessions/current/pin/turn-off"),
        ("POST", "/account/email-confirmation/code"),
        ("POST", "/account/email-confirmation"),
    ],
)
async def test_the_cookie_alone_opens_no_route(client: AsyncClient, method: str, path: str) -> None:
    await sign_up(client)

    response = await client.request(method, path, json={"code": "123456"})

    assert response.status_code == 401


async def test_a_form_from_another_site_cannot_open_an_account(client: AsyncClient) -> None:
    ana = await sign_up_with_pin(client)

    response = await client.post(
        f"/sessions/{ana['session_id']}/open",
        content='{"pin": "2580"}',
        headers={"Content-Type": "text/plain"},
    )

    assert response.status_code == 422


async def test_a_form_from_another_site_cannot_sign_in(client: AsyncClient) -> None:
    await sign_up(client)

    # A form can only send these types, and a browser asks before sending any other.
    response = await client.post(
        "/sessions",
        content='{"email": "ana@example.com", "password": "correct horse"}',
        headers={"Content-Type": "text/plain"},
    )

    assert response.status_code == 422
