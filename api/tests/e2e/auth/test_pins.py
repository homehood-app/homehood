"""An account with a PIN: closed until somebody opens it, and how the PIN is chosen."""

import asyncio
import logging
from datetime import timedelta
from uuid import uuid4

import jwt
import pytest
from httpx import AsyncClient, Response
from sqlmodel import col, select, update
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.errors.exceptions import UnauthorizedError
from src.modules.accounts.service import AccountsService
from src.modules.auth.passwords.service import PasswordsService
from src.modules.auth.pins.entities import Pin
from src.modules.auth.pins.hashes import create_pin_key
from src.modules.auth.pins.service import PinsService
from src.modules.rate_limits.service import RateLimitsService
from tests.e2e.conftest import NewDevice
from tests.e2e.helpers import (
    EMAIL,
    PASSWORD,
    PIN,
    WRONG_PIN,
    bearer,
    close_account,
    error_code,
    get_account,
    open_account,
    refresh,
    sign_in,
    sign_up,
    sign_up_with_pin,
    turn_on_pin,
)


async def time_passes(session: AsyncSession, time: timedelta) -> None:
    """Make it longer since the person last did something."""
    await session.exec(update(Pin).values(last_active_at=col(Pin.last_active_at) - time))


async def report_activity(client: AsyncClient, signed_in: dict) -> int:
    response = await client.post("/sessions/current/activity", headers=bearer(signed_in))
    return response.status_code


async def change_pin(client: AsyncClient, signed_in: dict, new_pin: str, **proof: str) -> Response:
    return await client.put(
        "/sessions/current/pin", headers=bearer(signed_in), json={"new_pin": new_pin, **proof}
    )


async def turn_off_pin(client: AsyncClient, signed_in: dict, **proof: str) -> Response:
    return await client.post(
        "/sessions/current/pin/turn-off", headers=bearer(signed_in), json=proof
    )


# --- Closed ---


async def test_the_cookie_does_not_get_past_the_pin(client: AsyncClient) -> None:
    ana = await sign_up_with_pin(client)
    await close_account(client, ana)
    before = dict(client.cookies)

    for key in ({}, {"pin_key": None}, {"pin_key": "guess"}, {"pin_key": ana["pin_key"]}):
        response = await refresh(client, ana, **key)
        assert response.status_code == 403
        assert error_code(response) == "pin_required"
        assert "access_token" not in response.text

    # The device is still signed in, and with the same cookie.
    assert dict(client.cookies) == before
    assert (await open_account(client, ana, pin=PIN)).status_code == 200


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
async def test_a_closed_account_answers_nothing_to_the_access_token_it_had(
    client: AsyncClient, method: str, path: str
) -> None:
    ana = await sign_up_with_pin(client)
    await close_account(client, ana)

    data = {"code": "123456", "pin": PIN, "new_pin": "1111"}
    response = await client.request(method, path, headers=bearer(ana), json=data)

    assert response.status_code == 403
    assert error_code(response) == "pin_required"


async def test_what_worked_before_closing_does_not_work_after_opening_again(
    client: AsyncClient,
) -> None:
    before = await sign_up_with_pin(client)
    await close_account(client, before)

    after = (await open_account(client, before, pin=PIN)).json()

    assert after["pin_key"] != before["pin_key"]
    assert (await get_account(client, before)).status_code == 403
    assert (await refresh(client, before, pin_key=before["pin_key"])).status_code == 403
    assert (await get_account(client, after)).status_code == 200


async def test_the_key_of_another_account_opens_nothing(client: AsyncClient) -> None:
    ana = await sign_up_with_pin(client)
    eva = await sign_up_with_pin(client, email="eva@example.com")

    response = await refresh(client, ana, pin_key=eva["pin_key"])

    assert error_code(response) == "pin_required"
    assert (await refresh(client, ana, pin_key=ana["pin_key"])).status_code == 200


async def test_an_access_token_does_not_give_the_key(client: AsyncClient) -> None:
    ana = await sign_up_with_pin(client)

    claims = jwt.decode(ana["access_token"], options={"verify_signature": False})

    assert ana["pin_key"] not in claims.values()
    assert (await refresh(client, ana, pin_key=claims["opening"])).status_code == 403
    assert create_pin_key(uuid4()) != ana["pin_key"]


async def test_closing_an_account_leaves_the_others_open(client: AsyncClient) -> None:
    ana = await sign_up_with_pin(client)
    eva = await sign_up_with_pin(client, email="eva@example.com")

    response = await close_account(client, ana)

    assert response.status_code == 204
    assert (await get_account(client, ana)).status_code == 403
    assert (await get_account(client, eva)).status_code == 200


async def test_closing_twice_or_without_a_pin_changes_nothing(client: AsyncClient) -> None:
    ana = await sign_up_with_pin(client)
    eva = (await sign_up(client, email="eva@example.com")).json()

    for signed_in in (ana, ana, eva):
        assert (await close_account(client, signed_in)).status_code == 204

    assert (await get_account(client, eva)).status_code == 200


# --- Opening ---


async def test_the_pin_opens_the_account(client: AsyncClient) -> None:
    ana = await sign_up_with_pin(client)
    await close_account(client, ana)

    response = await open_account(client, ana, pin=PIN)

    assert response.status_code == 200
    opened = response.json()
    assert opened["session_id"] == ana["session_id"]
    assert (await get_account(client, opened)).json()["email"] == EMAIL
    refreshed = (await refresh(client, opened, pin_key=opened["pin_key"])).json()
    assert refreshed["pin_key"] == opened["pin_key"]
    assert (await get_account(client, refreshed)).status_code == 200


async def test_the_password_opens_the_account_too(client: AsyncClient) -> None:
    ana = await sign_up_with_pin(client)
    await close_account(client, ana)

    wrong = await open_account(client, ana, password="not the password")
    right = await open_account(client, ana, password=PASSWORD)

    assert wrong.status_code == 400
    assert error_code(wrong) == "wrong_password"
    assert (await get_account(client, right.json())).status_code == 200


async def test_the_password_of_another_account_does_not_open_it(client: AsyncClient) -> None:
    ana = await sign_up_with_pin(client)
    await sign_up(client, email="eva@example.com", password="battery staple")
    await close_account(client, ana)

    response = await open_account(client, ana, password="battery staple")

    assert error_code(response) == "wrong_password"


async def test_opening_needs_the_cookie(client: AsyncClient, new_device: NewDevice) -> None:
    ana = await sign_up_with_pin(client)
    await close_account(client, ana)
    elsewhere = new_device()

    # More than the tries a PIN has: somebody without the cookie cannot use them up either.
    for _ in range(6):
        response = await open_account(elsewhere, ana, pin=WRONG_PIN)
        assert response.status_code == 401
        assert error_code(response) == "session_ended"
    assert (await open_account(elsewhere, ana, pin=PIN)).status_code == 401
    assert (await close_account(elsewhere, ana)).status_code == 401

    assert (await open_account(client, ana, pin=PIN)).status_code == 200


async def test_two_tabs_share_an_account_that_is_open(client: AsyncClient) -> None:
    first_tab = await sign_up_with_pin(client)

    second_tab = (await open_account(client, first_tab, pin=PIN)).json()

    assert second_tab["pin_key"] == first_tab["pin_key"]
    for tab in (first_tab, second_tab):
        assert (await get_account(client, tab)).status_code == 200


async def test_an_account_whose_pin_was_turned_off_just_opens(client: AsyncClient) -> None:
    ana = (await sign_up(client)).json()

    response = await open_account(client, ana, pin=PIN)

    assert response.status_code == 200
    assert response.json()["pin_key"] is None


@pytest.mark.parametrize(
    "proof",
    [{}, {"pin": PIN, "password": PASSWORD}, {"pin": "123"}, {"pin": "12345"}, {"pin": "12a4"}],
)
async def test_opening_takes_4_digits_or_a_password(client: AsyncClient, proof: dict) -> None:
    ana = await sign_up_with_pin(client)

    response = await open_account(client, ana, **proof)

    assert response.status_code == 422


# --- Wrong PINs ---


async def test_after_5_wrong_pins_only_the_password_works(client: AsyncClient) -> None:
    ana = await sign_up_with_pin(client)
    await close_account(client, ana)

    codes = [error_code(await open_account(client, ana, pin=WRONG_PIN)) for _ in range(6)]

    assert codes == ["wrong_pin"] * 4 + ["pin_blocked"] * 2
    # Not even the right one, however long it takes.
    right = await open_account(client, ana, pin=PIN)
    assert right.status_code == 400
    assert error_code(right) == "pin_blocked"

    assert (await open_account(client, ana, password=PASSWORD)).status_code == 200
    await close_account(client, ana)
    assert (await open_account(client, ana, pin=PIN)).status_code == 200


async def test_only_wrong_pins_in_a_row_count(client: AsyncClient) -> None:
    ana = await sign_up_with_pin(client)

    for _ in range(3):
        for _ in range(4):
            assert error_code(await open_account(client, ana, pin=WRONG_PIN)) == "wrong_pin"
        assert (await open_account(client, ana, pin=PIN)).status_code == 200


async def test_a_wrong_password_does_not_bring_the_pin_back(client: AsyncClient) -> None:
    ana = await sign_up_with_pin(client)
    for _ in range(5):
        await open_account(client, ana, pin=WRONG_PIN)

    await open_account(client, ana, password="wrong")

    assert error_code(await open_account(client, ana, pin=PIN)) == "pin_blocked"


async def test_the_count_is_one_for_opening_changing_and_turning_off(client: AsyncClient) -> None:
    ana = await sign_up_with_pin(client)
    headers = bearer(ana)
    pin = {"pin": WRONG_PIN}

    responses = [
        await open_account(client, ana, **pin),
        await client.put("/sessions/current/pin", headers=headers, json={**pin, "new_pin": "1111"}),
        await open_account(client, ana, **pin),
        await client.post("/sessions/current/pin/turn-off", headers=headers, json=pin),
        await open_account(client, ana, **pin),
    ]

    codes = [error_code(response) for response in responses]
    assert codes == ["wrong_pin"] * 4 + ["pin_blocked"]
    # What is open stays open.
    assert (await get_account(client, ana)).status_code == 200


async def test_wrong_pins_of_one_account_do_not_count_for_another(
    client: AsyncClient, new_device: NewDevice
) -> None:
    ana = await sign_up_with_pin(client)
    other_device = new_device()
    elsewhere = (await turn_on_pin(other_device, (await sign_in(other_device)).json())).json()
    for _ in range(5):
        await open_account(client, ana, pin=WRONG_PIN)

    assert (await open_account(other_device, elsewhere, pin=PIN)).status_code == 200


async def test_wrong_pins_at_the_same_time_all_count(parallel_client: AsyncClient) -> None:
    ana = await sign_up_with_pin(parallel_client)
    headers = bearer(ana)
    change = {"pin": WRONG_PIN, "new_pin": "1111"}

    responses = await asyncio.gather(
        *(open_account(parallel_client, ana, pin=WRONG_PIN) for _ in range(10)),
        *(
            parallel_client.put("/sessions/current/pin", headers=headers, json=change)
            for _ in range(10)
        ),
    )

    codes = [error_code(response) for response in responses]
    assert (codes.count("wrong_pin"), codes.count("pin_blocked")) == (4, 16)
    assert error_code(await open_account(parallel_client, ana, pin=PIN)) == "pin_blocked"


async def test_the_password_opens_in_several_tabs_at_the_same_time(
    parallel_client: AsyncClient,
) -> None:
    ana = await sign_up_with_pin(parallel_client)

    async def open_later(milliseconds: int) -> Response:
        # One is counting its try when another saves that the password was right.
        await asyncio.sleep(milliseconds / 1000)
        return await open_account(parallel_client, ana, password=PASSWORD)

    for _ in range(5):
        responses = await asyncio.gather(*(open_later(4 * tab) for tab in range(9)))

        assert {response.status_code for response in responses} == {200}
        assert len({response.json()["pin_key"] for response in responses}) == 1


async def test_the_password_has_the_limits_of_signing_in(client: AsyncClient) -> None:
    ana = await sign_up_with_pin(client)
    for _ in range(5):
        assert (await open_account(client, ana, password="wrong")).status_code == 400
    for _ in range(5):
        assert (await sign_in(client, password="wrong")).status_code == 401

    response = await open_account(client, ana, password=PASSWORD)

    assert response.status_code == 429
    assert error_code(response) == "too_many_attempts"
    # The PIN is still a way in.
    assert (await open_account(client, ana, pin=PIN)).status_code == 200


# --- Without use ---


async def test_an_account_closes_after_5_minutes_without_use(
    client: AsyncClient, session: AsyncSession
) -> None:
    ana = await sign_up_with_pin(client)
    await time_passes(session, timedelta(minutes=4, seconds=50))
    assert (await get_account(client, ana)).status_code == 200

    # The requests of the page are not the person: only 10 more seconds are left.
    await refresh(client, ana, pin_key=ana["pin_key"])
    await time_passes(session, timedelta(seconds=10))

    for response in (
        await get_account(client, ana),
        await refresh(client, ana, pin_key=ana["pin_key"]),
    ):
        assert error_code(response) == "pin_required"
    # Too late to say it.
    assert await report_activity(client, ana) == 403

    opened = (await open_account(client, ana, pin=PIN)).json()
    assert opened["pin_key"] != ana["pin_key"]


async def test_using_the_account_keeps_it_open(client: AsyncClient, session: AsyncSession) -> None:
    ana = await sign_up_with_pin(client)

    for _ in range(3):
        await time_passes(session, timedelta(minutes=4))
        assert await report_activity(client, ana) == 204

    assert (await get_account(client, ana)).status_code == 200


async def test_using_one_account_does_not_keep_another_open(
    client: AsyncClient, session: AsyncSession
) -> None:
    ana = await sign_up_with_pin(client)
    eva = await sign_up_with_pin(client, email="eva@example.com")
    await time_passes(session, timedelta(minutes=4))
    await report_activity(client, ana)
    await time_passes(session, timedelta(minutes=2))

    assert (await get_account(client, ana)).status_code == 200
    assert (await get_account(client, eva)).status_code == 403


async def test_an_account_without_a_pin_never_closes(client: AsyncClient) -> None:
    ana = (await sign_up(client)).json()

    assert await report_activity(client, ana) == 204
    assert (await refresh(client, ana)).json()["pin_key"] is None


# --- Signing in again, and signing out ---


async def test_signing_in_again_keeps_the_pin_and_opens_the_account(
    client: AsyncClient, session: AsyncSession
) -> None:
    before = await sign_up_with_pin(client)
    await close_account(client, before)
    for _ in range(5):
        await open_account(client, before, pin=WRONG_PIN)

    after = (await sign_in(client)).json()

    assert after["session_id"] != before["session_id"]
    assert (await get_account(client, after)).status_code == 200
    assert (await refresh(client, after, pin_key=after["pin_key"])).status_code == 200
    await close_account(client, after)
    assert (await refresh(client, after, pin_key=after["pin_key"])).status_code == 403
    # The password started the count again.
    assert (await open_account(client, after, pin=PIN)).status_code == 200
    assert len((await session.exec(select(Pin))).all()) == 1


async def test_signing_in_again_ends_what_was_open(client: AsyncClient) -> None:
    before = await sign_up_with_pin(client)

    after = (await sign_in(client)).json()

    assert after["pin_key"] != before["pin_key"]
    assert (await refresh(client, after, pin_key=before["pin_key"])).status_code == 403


async def test_signing_in_on_another_device_has_no_pin(
    client: AsyncClient, new_device: NewDevice
) -> None:
    ana = await sign_up_with_pin(client)
    other_device = new_device()

    elsewhere = (await sign_in(other_device)).json()

    assert elsewhere["pin_key"] is None
    assert (await refresh(other_device, elsewhere)).status_code == 200
    assert (await refresh(client, ana)).status_code == 403


@pytest.mark.parametrize("everywhere", [True, False])
async def test_a_closed_account_can_be_signed_out_from_another_device(
    client: AsyncClient, new_device: NewDevice, session: AsyncSession, everywhere: bool
) -> None:
    ana = await sign_up_with_pin(client)
    await close_account(client, ana)
    phone = new_device()
    on_phone = (await sign_in(phone)).json()

    path = "/sessions" if everywhere else f"/sessions/{ana['session_id']}"
    assert (await phone.delete(path, headers=bearer(on_phone))).status_code == 204

    response = await open_account(client, ana, pin=PIN)
    assert response.status_code == 401
    assert error_code(response) == "session_ended"
    # The cookie is good for nothing now.
    assert not client.cookies
    assert (await session.exec(select(Pin))).all() == []
    # Signing in again is not coming back to what it was.
    assert (await sign_in(client)).json()["pin_key"] is None


async def test_signing_out_an_account_leaves_the_others_as_they_are(client: AsyncClient) -> None:
    ana = await sign_up_with_pin(client)
    eva = await sign_up_with_pin(client, email="eva@example.com")
    bia = await sign_up_with_pin(client, email="bia@example.com")
    await close_account(client, bia)

    await client.delete("/sessions/current", headers=bearer(ana))

    assert (await get_account(client, eva)).status_code == 200
    assert (await get_account(client, bia)).status_code == 403
    assert (await open_account(client, bia, pin=PIN)).status_code == 200


# --- Secrets ---


async def test_no_pin_or_key_is_stored_or_logged(
    client: AsyncClient, session: AsyncSession, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.DEBUG)
    ana = await sign_up_with_pin(client)
    await refresh(client, ana, pin_key=ana["pin_key"])
    for proof in ({"pin": WRONG_PIN}, {"pin": "98765"}, {"password": "a wrong password"}):
        response = await open_account(client, ana, **proof)
        assert next(iter(proof.values())) not in response.text
    change = {"pin": PIN, "new_pin": "7391"}
    await client.put("/sessions/current/pin", headers=bearer(ana), json=change)
    await close_account(client, ana)
    await open_account(client, ana, pin="7391")

    # httpx and httpcore are the test's own client.
    logged = "\n".join(
        record.getMessage() for record in caplog.records if not record.name.startswith("http")
    )
    stored = (await session.exec(select(Pin))).one()
    for secret in (ana["pin_key"], "a wrong password"):
        assert secret not in logged
    for digits in (PIN, WRONG_PIN, "98765", "7391"):
        assert f"'{digits}'" not in logged
        assert f'"{digits}"' not in logged
    assert ana["pin_key"] not in str(stored.model_dump())
    assert len(stored.pin_hash) == 64


# --- Turning on ---


async def test_turning_a_pin_on_leaves_the_account_open_here(client: AsyncClient) -> None:
    before = (await sign_up(client)).json()

    response = await turn_on_pin(client, before)

    assert response.status_code == 201
    after = response.json()
    assert after["session_id"] == before["session_id"]
    assert (await get_account(client, after)).status_code == 200
    assert (await refresh(client, after, pin_key=after["pin_key"])).status_code == 200
    # Another tab asks for the PIN: what it has is from before.
    assert error_code(await get_account(client, before)) == "pin_required"


async def test_a_pin_protects_the_account_on_one_device_only(
    client: AsyncClient, new_device: NewDevice
) -> None:
    ana = (await sign_up(client)).json()
    other_device = new_device()
    elsewhere = (await sign_in(other_device)).json()
    eva = (await sign_up(client, email="eva@example.com")).json()

    await turn_on_pin(client, ana)

    assert (await get_account(other_device, elsewhere)).status_code == 200
    assert (await refresh(other_device, elsewhere)).status_code == 200
    assert (await get_account(client, eva)).status_code == 200


async def test_a_pin_is_turned_on_once(client: AsyncClient) -> None:
    ana = await sign_up_with_pin(client)

    response = await turn_on_pin(client, ana, "1111")

    assert response.status_code == 409
    assert error_code(response) == "pin_already_on"
    await close_account(client, ana)
    assert (await open_account(client, ana, pin=PIN)).status_code == 200


async def test_two_tabs_turning_a_pin_on_at_once_make_one(parallel_client: AsyncClient) -> None:
    ana = (await sign_up(parallel_client)).json()

    responses = await asyncio.gather(*(turn_on_pin(parallel_client, ana) for _ in range(4)))

    # The ones that come later find a PIN, before or after their token is checked.
    statuses = sorted(response.status_code for response in responses)
    assert statuses[0] == 201
    assert set(statuses[1:]) <= {403, 409}


async def test_a_pin_is_not_turned_on_once_the_device_is_signed_out(session: AsyncSession) -> None:
    accounts, rate_limits = AccountsService(session), RateLimitsService(session)
    passwords = PasswordsService(session, accounts=accounts, rate_limits=rate_limits)

    # The access token was good, and the session ended just after.
    with pytest.raises(UnauthorizedError):
        await PinsService(session, passwords=passwords).turn_on(uuid4(), PIN)


# The one before the last has 4 digits, but not from 0 to 9.
@pytest.mark.parametrize(
    "pin", ["", "123", "12345", "12a4", "-123", "\uff11\uff12\uff13\uff14", "1.23"]
)
async def test_a_pin_has_4_digits(client: AsyncClient, pin: str) -> None:
    ana = (await sign_up(client)).json()

    response = await turn_on_pin(client, ana, pin)

    assert response.status_code == 422
    assert response.json()["error"]["details"][0]["field"] == "pin"
    assert (await get_account(client, ana)).status_code == 200


async def test_a_pin_can_start_with_zero(client: AsyncClient) -> None:
    ana = (await turn_on_pin(client, (await sign_up(client)).json(), "0007")).json()

    assert error_code(await open_account(client, ana, pin="7000")) == "wrong_pin"
    assert (await open_account(client, ana, pin="0007")).status_code == 200


async def test_equal_pins_do_not_look_equal_in_the_database(
    client: AsyncClient, session: AsyncSession
) -> None:
    await sign_up_with_pin(client)
    await sign_up_with_pin(client, email="eva@example.com")

    ana, eva = (await session.exec(select(Pin))).all()

    assert ana.pin_hash != eva.pin_hash


# --- Changing ---


@pytest.mark.parametrize("proof", [{"pin": PIN}, {"password": PASSWORD}])
async def test_the_pin_or_the_password_changes_the_pin(client: AsyncClient, proof: dict) -> None:
    ana = await sign_up_with_pin(client)

    assert (await change_pin(client, ana, "1111", **proof)).status_code == 204

    assert (await get_account(client, ana)).status_code == 200
    await close_account(client, ana)
    assert error_code(await open_account(client, ana, pin=PIN)) == "wrong_pin"
    assert (await open_account(client, ana, pin="1111")).status_code == 200


async def test_without_the_pin_or_the_password_the_pin_does_not_change(
    client: AsyncClient,
) -> None:
    ana = await sign_up_with_pin(client)

    assert (await change_pin(client, ana, "1111")).status_code == 422
    assert error_code(await change_pin(client, ana, "1111", pin=WRONG_PIN)) == "wrong_pin"
    wrong_password = await change_pin(client, ana, "1111", password="not the password")
    assert error_code(wrong_password) == "wrong_password"

    await close_account(client, ana)
    assert (await open_account(client, ana, pin=PIN)).status_code == 200


async def test_the_password_changes_a_pin_that_was_wrong_too_many_times(
    client: AsyncClient,
) -> None:
    ana = await sign_up_with_pin(client)
    for _ in range(5):
        await change_pin(client, ana, "1111", pin=WRONG_PIN)
    assert error_code(await change_pin(client, ana, "1111", pin=PIN)) == "pin_blocked"

    assert (await change_pin(client, ana, "1111", password=PASSWORD)).status_code == 204

    assert (await open_account(client, ana, pin="1111")).status_code == 200


# --- Turning off ---


@pytest.mark.parametrize("proof", [{"pin": PIN}, {"password": PASSWORD}])
async def test_the_pin_or_the_password_turns_the_pin_off(client: AsyncClient, proof: dict) -> None:
    ana = await sign_up_with_pin(client)

    assert (await turn_off_pin(client, ana, **proof)).status_code == 204

    assert (await get_account(client, ana)).status_code == 200
    refreshed = await refresh(client, ana)
    assert refreshed.status_code == 200
    assert refreshed.json()["pin_key"] is None
    # And on again, with another one.
    assert (await turn_on_pin(client, refreshed.json(), "1111")).status_code == 201


async def test_without_the_pin_or_the_password_the_pin_stays_on(client: AsyncClient) -> None:
    ana = await sign_up_with_pin(client)

    assert (await turn_off_pin(client, ana)).status_code == 422
    assert error_code(await turn_off_pin(client, ana, pin=WRONG_PIN)) == "wrong_pin"
    wrong_password = await turn_off_pin(client, ana, password="not the password")
    assert error_code(wrong_password) == "wrong_password"

    # The account still asks for it.
    await close_account(client, ana)
    assert (await refresh(client, ana)).status_code == 403
    assert (await open_account(client, ana, pin=PIN)).status_code == 200


async def test_the_password_turns_off_a_pin_that_was_wrong_too_many_times(
    client: AsyncClient,
) -> None:
    ana = await sign_up_with_pin(client)
    for _ in range(5):
        await turn_off_pin(client, ana, pin=WRONG_PIN)
    assert error_code(await turn_off_pin(client, ana, pin=PIN)) == "pin_blocked"

    assert (await turn_off_pin(client, ana, password=PASSWORD)).status_code == 204


async def test_there_has_to_be_a_pin_to_change_or_turn_off(client: AsyncClient) -> None:
    ana = (await sign_up(client)).json()

    for response in (
        await change_pin(client, ana, "1111", pin=PIN),
        await turn_off_pin(client, ana, password=PASSWORD),
    ):
        assert response.status_code == 409
        assert error_code(response) == "no_pin"
