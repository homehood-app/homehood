import asyncio
import logging
from datetime import timedelta
from uuid import uuid7

import pytest
from httpx import AsyncClient
from sqlmodel import func, select, update
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.clock import utc_now
from src.core.config import settings
from src.integrations.email.client import EmailClient
from src.integrations.email.dependencies import get_email_client
from src.modules.accounts.entities import Account
from src.modules.auth.confirmation_codes.entities import ConfirmationCode
from src.modules.auth.sign_up.entities import PendingSignUp
from tests.e2e.conftest import NewDevice
from tests.e2e.helpers import (
    EMAIL,
    PASSWORD,
    Inbox,
    ask_for_new_code,
    confirm,
    error_code,
    get_account,
    sign_in,
    sign_up,
    wrong,
)


async def count(session: AsyncSession, table: type[Account | PendingSignUp]) -> int:
    return (await session.exec(select(func.count()).select_from(table))).one()


# --- Where the installation asks for confirmation ---


async def test_the_account_exists_once_the_code_is_confirmed(
    client: AsyncClient, inbox: Inbox, session: AsyncSession
) -> None:
    waiting = await sign_up(client, name="  Ana  ", email="Ana@Example.com")

    assert waiting.status_code == 201
    assert waiting.json()["status"] == "waiting_for_code"
    assert waiting.json()["email"] == EMAIL
    assert "set-cookie" not in waiting.headers
    assert await count(session, Account) == 0

    signed_in = await confirm(client, waiting.json()["sign_up_id"], inbox.last_code())

    assert signed_in.status_code == 201
    assert signed_in.json()["account"] == {
        "id": signed_in.json()["account"]["id"],
        "name": "Ana",
        "email": EMAIL,
        "needs_email_confirmation": False,
    }
    assert (await get_account(client, signed_in.json())).status_code == 200
    assert await count(session, PendingSignUp) == 0
    assert (await session.exec(select(ConfirmationCode))).all() == []


async def test_the_password_and_the_code_are_not_stored(
    client: AsyncClient, inbox: Inbox, session: AsyncSession
) -> None:
    await sign_up(client)

    stored = (await session.exec(select(PendingSignUp))).one()
    code = (await session.exec(select(ConfirmationCode))).one()
    assert stored.password_hash.startswith("$argon2id$")
    assert PASSWORD not in stored.password_hash
    assert inbox.last_code() not in code.code_hash


@pytest.mark.parametrize(
    ("header", "subject"),
    [
        ("pt-BR,pt;q=0.9,en;q=0.8", "Seu código de confirmação do Homehood"),
        ("en-US", "Your Homehood confirmation code"),
        ("fr", "Your Homehood confirmation code"),
    ],
)
async def test_the_email_is_in_the_language_of_the_device(
    client: AsyncClient, inbox: Inbox, header: str, subject: str
) -> None:
    client.headers["Accept-Language"] = header

    await sign_up(client)

    assert inbox.messages[0]["Subject"] == subject
    assert len(inbox.last_code()) == 6


async def test_a_new_code_cancels_the_previous_one(client: AsyncClient, inbox: Inbox) -> None:
    sign_up_id = (await sign_up(client)).json()["sign_up_id"]
    first = inbox.last_code()

    response = await ask_for_new_code(client, sign_up_id)

    assert response.status_code == 200
    assert response.json()["email"] == EMAIL
    second = inbox.last_code()
    if first != second:
        assert error_code(await confirm(client, sign_up_id, first)) == "wrong_or_expired_code"
    assert (await confirm(client, sign_up_id, second)).status_code == 201


async def test_the_address_can_be_corrected(client: AsyncClient, inbox: Inbox) -> None:
    sign_up_id = (await sign_up(client, email="anna@example.com")).json()["sign_up_id"]

    response = await ask_for_new_code(client, sign_up_id, email="ANA@example.com")

    assert response.json()["email"] == EMAIL
    signed_in = await confirm(client, sign_up_id, inbox.last_code(EMAIL))
    assert signed_in.json()["account"]["email"] == EMAIL


async def test_a_code_sent_to_one_address_does_not_confirm_another(
    client: AsyncClient, inbox: Inbox
) -> None:
    sign_up_id = (await sign_up(client, email="mine@example.com")).json()["sign_up_id"]
    await ask_for_new_code(client, sign_up_id, email="victim@example.com")
    if inbox.last_code("mine@example.com") == inbox.last_code("victim@example.com"):
        pytest.skip("The two random codes are the same.")

    response = await confirm(client, sign_up_id, inbox.last_code("mine@example.com"))

    assert response.status_code == 400


async def test_an_unknown_sign_up_sends_no_email(client: AsyncClient, inbox: Inbox) -> None:
    response = await ask_for_new_code(client, str(uuid7()), email=EMAIL)

    assert response.status_code == 404
    assert inbox.messages == []


async def test_an_id_that_is_not_one_is_refused(client: AsyncClient) -> None:
    for response in (
        await confirm(client, "not-an-id", "123456"),
        await ask_for_new_code(client, "not-an-id"),
    ):
        assert response.status_code == 422
        assert response.json()["error"]["details"][0]["field"] == "sign_up_id"


async def test_a_wrong_code_is_refused(
    client: AsyncClient, inbox: Inbox, session: AsyncSession
) -> None:
    sign_up_id = (await sign_up(client)).json()["sign_up_id"]

    response = await confirm(client, sign_up_id, wrong(inbox.last_code()))

    assert response.status_code == 400
    assert error_code(response) == "wrong_or_expired_code"
    assert await count(session, Account) == 0


async def test_an_expired_code_is_refused(
    client: AsyncClient, inbox: Inbox, session: AsyncSession
) -> None:
    sign_up_id = (await sign_up(client)).json()["sign_up_id"]
    await session.exec(update(ConfirmationCode).values(expires_at=utc_now()))

    response = await confirm(client, sign_up_id, inbox.last_code())

    assert error_code(response) == "wrong_or_expired_code"


async def test_a_code_stops_working_after_5_wrong_tries(client: AsyncClient, inbox: Inbox) -> None:
    sign_up_id = (await sign_up(client)).json()["sign_up_id"]
    code = inbox.last_code()
    for _ in range(5):
        await confirm(client, sign_up_id, wrong(code))

    assert error_code(await confirm(client, sign_up_id, code)) == "wrong_or_expired_code"

    # A new one starts over.
    await ask_for_new_code(client, sign_up_id)
    assert (await confirm(client, sign_up_id, inbox.last_code())).status_code == 201


async def test_a_sign_up_is_confirmed_once(client: AsyncClient, inbox: Inbox) -> None:
    sign_up_id = (await sign_up(client)).json()["sign_up_id"]
    await confirm(client, sign_up_id, inbox.last_code())

    response = await confirm(client, sign_up_id, inbox.last_code())

    assert response.status_code == 404
    assert error_code(response) == "sign_up_not_found"


async def test_an_address_nobody_confirmed_is_free(
    client: AsyncClient, inbox: Inbox, new_device: NewDevice
) -> None:
    first = (await sign_up(client)).json()["sign_up_id"]
    first_code = inbox.last_code()
    other = new_device()
    second = await sign_up(other, name="Eva")
    assert second.status_code == 201
    confirmed = await confirm(other, second.json()["sign_up_id"], inbox.last_code())
    assert confirmed.json()["account"]["name"] == "Eva"

    # Somebody else confirmed the address first.
    response = await confirm(client, first, first_code)

    assert response.status_code == 409
    assert error_code(response) == "email_in_use"


async def test_two_people_confirming_the_same_address_at_once_make_one_account(
    parallel_client: AsyncClient, inbox: Inbox, app
) -> None:
    # `inbox` brings the shared session of `client`, and this test needs one per request.
    app.dependency_overrides.clear()
    app.dependency_overrides[get_email_client] = lambda: EmailClient(
        provider=inbox, sender="homehood@example.com"
    )
    sign_ups = []
    for name in ("Ana", "Eva"):
        sign_up_id = (await sign_up(parallel_client, name=name)).json()["sign_up_id"]
        sign_ups.append((sign_up_id, inbox.last_code()))

    responses = await asyncio.gather(
        *(confirm(parallel_client, sign_up_id, code) for sign_up_id, code in sign_ups)
    )

    assert sorted(response.status_code for response in responses) == [201, 409]


async def test_the_same_code_twice_at_once_makes_one_account(
    parallel_client: AsyncClient, inbox: Inbox, app
) -> None:
    app.dependency_overrides.clear()
    app.dependency_overrides[get_email_client] = lambda: EmailClient(
        provider=inbox, sender="homehood@example.com"
    )
    sign_up_id = (await sign_up(parallel_client)).json()["sign_up_id"]

    responses = await asyncio.gather(
        *(confirm(parallel_client, sign_up_id, inbox.last_code()) for _ in range(3))
    )

    assert sorted(response.status_code for response in responses) == [201, 404, 404]


async def test_a_sign_up_is_erased_after_a_day(
    client: AsyncClient, inbox: Inbox, session: AsyncSession
) -> None:
    sign_up_id = (await sign_up(client)).json()["sign_up_id"]
    await session.exec(update(PendingSignUp).values(created_at=utc_now() - timedelta(hours=25)))

    assert (await confirm(client, sign_up_id, inbox.last_code())).status_code == 404

    await sign_up(client, email="eva@example.com")
    assert await count(session, PendingSignUp) == 1


async def test_when_the_email_cannot_be_sent_the_person_tries_again(
    client: AsyncClient, inbox: Inbox, session: AsyncSession
) -> None:
    inbox.is_down = True
    response = await sign_up(client)
    assert response.status_code == 503
    assert error_code(response) == "email_not_sent"
    assert await count(session, PendingSignUp) == 0

    inbox.is_down = False
    sign_up_id = (await sign_up(client)).json()["sign_up_id"]

    # When only the new code fails, the one the person already has keeps working.
    inbox.is_down = True
    assert (await ask_for_new_code(client, sign_up_id)).status_code == 503
    assert (await confirm(client, sign_up_id, inbox.last_code())).status_code == 201


# --- Where it does not ---


async def test_without_confirmation_the_account_exists_at_once(client: AsyncClient) -> None:
    response = await sign_up(client)

    assert response.status_code == 201
    assert response.json()["status"] == "signed_in"
    assert response.json()["account"]["needs_email_confirmation"] is False
    assert (await get_account(client, response.json())).json() == response.json()["account"]


async def test_an_installation_that_sends_email_can_turn_confirmation_off(
    client: AsyncClient, inbox: Inbox, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(settings, "email_confirmation", False)

    assert (await sign_up(client)).json()["status"] == "signed_in"
    assert inbox.messages == []


async def test_two_people_signing_up_with_the_same_address_at_once_make_one_account(
    parallel_client: AsyncClient,
) -> None:
    responses = await asyncio.gather(
        *(sign_up(parallel_client, name=name) for name in ("Ana", "Eva", "Bia"))
    )

    assert sorted(response.status_code for response in responses) == [201, 409, 409]
    refused = [response for response in responses if response.status_code == 409]
    assert {error_code(response) for response in refused} == {"email_in_use"}


# --- In both ---


@pytest.mark.parametrize("email", [EMAIL, "ANA@example.com"])
async def test_an_address_in_use_is_refused(
    client: AsyncClient, session: AsyncSession, email: str
) -> None:
    await sign_up(client)

    response = await sign_up(client, email=email)

    assert response.status_code == 409
    assert error_code(response) == "email_in_use"
    assert await count(session, Account) == 1


@pytest.mark.parametrize(
    ("changes", "field"),
    [
        ({"name": "   "}, "name"),
        ({"name": "x" * 101}, "name"),
        ({"name": "Ana\nEva"}, "name"),
        ({"name": "Ana\x00"}, "name"),
        ({"email": "ana"}, "email"),
        ({"email": "ana@example.com, eva@example.com"}, "email"),
        ({"password": "7 chars"}, "password"),
        ({"password": "x" * 257}, "password"),
    ],
)
async def test_a_field_that_is_not_valid_is_named(
    client: AsyncClient, session: AsyncSession, changes: dict[str, str], field: str
) -> None:
    response = await sign_up(client, **changes)

    assert response.status_code == 422
    assert error_code(response) == "invalid_request"
    details = response.json()["error"]["details"]
    assert [detail["field"] for detail in details] == [field]
    assert details[0]["code"]
    # What was sent may be a password, so the answer does not repeat it.
    assert "input" not in response.text
    assert await count(session, Account) == 0


async def test_any_8_characters_make_a_password(client: AsyncClient) -> None:
    password = "ção 🏠 !é"
    assert len(password) == 8

    assert (await sign_up(client, password=password)).status_code == 201
    assert (await sign_in(client, password=password)).status_code == 201


async def test_nothing_personal_or_secret_is_logged(
    client: AsyncClient, inbox: Inbox, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.DEBUG)
    inbox.is_down = True
    await sign_up(client)
    inbox.is_down = False
    sign_up_id = (await sign_up(client)).json()["sign_up_id"]
    code = inbox.last_code()
    await confirm(client, sign_up_id, "not a code")
    await confirm(client, sign_up_id, wrong(code))
    await ask_for_new_code(client, sign_up_id, email="not an address")
    signed_in = (await confirm(client, sign_up_id, code)).json()
    await sign_in(client, password="not the password")

    # httpx and httpcore are the test's own client.
    logged = "\n".join(
        record.getMessage() for record in caplog.records if not record.name.startswith("http")
    )
    assert "Could not send an email" in logged
    access_token = signed_in["access_token"]
    for secret in (EMAIL, PASSWORD, sign_up_id, code, access_token, *client.cookies.values()):
        assert secret not in logged
