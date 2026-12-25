import pytest
from httpx import AsyncClient
from sqlmodel import update
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.clock import utc_now
from src.core.config import settings
from src.modules.auth.confirmation_codes.entities import ConfirmationCode
from tests.e2e.helpers import (
    Inbox,
    bearer,
    error_code,
    get_account,
    refresh,
    sign_in,
    sign_up,
    wrong,
)

CODE_URL = "/account/email-confirmation/code"
CONFIRM_URL = "/account/email-confirmation"


@pytest.fixture
async def headers(
    client: AsyncClient, inbox: Inbox, monkeypatch: pytest.MonkeyPatch
) -> dict[str, str]:
    """Sign up while confirmation is off, then turn it on."""
    monkeypatch.setattr(settings, "email_confirmation", False)
    signed_in = (await sign_up(client)).json()
    assert signed_in["account"]["needs_email_confirmation"] is False
    monkeypatch.setattr(settings, "email_confirmation", None)
    return bearer(signed_in)


async def needs_confirmation(client: AsyncClient, headers: dict[str, str]) -> bool:
    response = await client.get("/account", headers=headers)
    return response.json()["needs_email_confirmation"]


async def test_the_account_keeps_working_and_shows_the_notice(
    client: AsyncClient, headers: dict[str, str]
) -> None:
    assert await needs_confirmation(client, headers)

    signed_in = await sign_in(client)
    assert signed_in.json()["account"]["needs_email_confirmation"] is True
    refreshed = await refresh(client, signed_in.json())
    assert refreshed.json()["account"]["needs_email_confirmation"] is True
    assert (await get_account(client, refreshed.json())).status_code == 200


async def test_the_code_confirms_the_address(
    client: AsyncClient, headers: dict[str, str], inbox: Inbox
) -> None:
    client.headers["Accept-Language"] = "pt-BR"
    sent = await client.post(CODE_URL, headers=headers)
    assert sent.status_code == 200
    assert sent.json()["email"] == "ana@example.com"
    assert inbox.messages[-1]["Subject"] == "Seu código de confirmação do Homehood"

    response = await client.post(CONFIRM_URL, headers=headers, json={"code": inbox.last_code()})

    assert response.status_code == 200
    assert response.json()["needs_email_confirmation"] is False
    assert not await needs_confirmation(client, headers)

    # There is nothing left to confirm.
    assert error_code(await client.post(CODE_URL, headers=headers)) == "email_already_confirmed"


async def test_a_new_code_cancels_the_previous_one(
    client: AsyncClient, headers: dict[str, str], inbox: Inbox
) -> None:
    await client.post(CODE_URL, headers=headers)
    first = inbox.last_code()
    await client.post(CODE_URL, headers=headers)
    second = inbox.last_code()

    if first != second:
        response = await client.post(CONFIRM_URL, headers=headers, json={"code": first})
        assert error_code(response) == "wrong_or_expired_code"
    response = await client.post(CONFIRM_URL, headers=headers, json={"code": second})
    assert response.status_code == 200


async def test_a_wrong_or_expired_code_changes_nothing(
    client: AsyncClient, headers: dict[str, str], inbox: Inbox, session: AsyncSession
) -> None:
    never_sent = await client.post(CONFIRM_URL, headers=headers, json={"code": "123456"})
    assert error_code(never_sent) == "wrong_or_expired_code"

    await client.post(CODE_URL, headers=headers)
    code = inbox.last_code()
    response = await client.post(CONFIRM_URL, headers=headers, json={"code": wrong(code)})
    assert response.status_code == 400

    await session.exec(update(ConfirmationCode).values(expires_at=utc_now()))
    response = await client.post(CONFIRM_URL, headers=headers, json={"code": code})
    assert response.status_code == 400
    assert await needs_confirmation(client, headers)


async def test_when_the_email_cannot_be_sent_the_previous_code_works(
    client: AsyncClient, headers: dict[str, str], inbox: Inbox
) -> None:
    await client.post(CODE_URL, headers=headers)
    inbox.is_down = True

    assert (await client.post(CODE_URL, headers=headers)).status_code == 503

    response = await client.post(CONFIRM_URL, headers=headers, json={"code": inbox.last_code()})
    assert response.status_code == 200


async def test_there_is_nothing_to_confirm_where_it_is_off(client: AsyncClient) -> None:
    signed_in = (await sign_up(client)).json()

    for url in (CODE_URL, CONFIRM_URL):
        response = await client.post(url, headers=bearer(signed_in), json={"code": "123456"})
        assert response.status_code == 409
        assert error_code(response) == "email_confirmation_off"
