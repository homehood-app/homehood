import asyncio

import pytest
from httpx import AsyncClient
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.modules.auth.pins.entities import Pin
from tests.e2e.conftest import NewDevice
from tests.e2e.helpers import (
    PIN,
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
