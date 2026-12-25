import asyncio

import pytest
from httpx import AsyncClient, Response
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.modules.auth.pins.entities import Pin
from tests.e2e.conftest import NewDevice
from tests.e2e.helpers import (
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


async def change_pin(client: AsyncClient, signed_in: dict, new_pin: str, **proof: str) -> Response:
    return await client.put(
        "/sessions/current/pin", headers=bearer(signed_in), json={"new_pin": new_pin, **proof}
    )


async def turn_off_pin(client: AsyncClient, signed_in: dict, **proof: str) -> Response:
    return await client.post(
        "/sessions/current/pin/turn-off", headers=bearer(signed_in), json=proof
    )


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
