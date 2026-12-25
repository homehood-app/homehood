import asyncio
from datetime import timedelta

import pytest
from httpx import AsyncClient, Response
from sqlmodel import col, select, update
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core import network
from src.core.config import settings
from src.modules.auth.confirmation_codes import limits as code_limits
from src.modules.auth.passwords import limits as password_limits
from src.modules.rate_limits.entities import RateLimit
from src.modules.rate_limits.exceptions import TooManyAttemptsError
from src.modules.rate_limits.service import Limit, RateLimitsService
from tests.e2e.conftest import NewDevice
from tests.e2e.helpers import (
    EMAIL,
    Inbox,
    ask_for_new_code,
    bearer,
    confirm,
    error_code,
    sign_in,
    sign_up,
    wrong,
)

LIMIT = Limit("test", uses=3, every=timedelta(minutes=5))


async def time_passes(session: AsyncSession, time: timedelta) -> None:
    await session.exec(update(RateLimit).values(restored_at=col(RateLimit.restored_at) - time))


def assert_too_many(response: Response, *, at_most: timedelta) -> None:
    assert response.status_code == 429
    assert error_code(response) == "too_many_attempts"
    assert 0 < int(response.headers["Retry-After"]) <= at_most.total_seconds()


# --- The counting ---


async def test_uses_run_out_and_come_back_one_at_a_time(session: AsyncSession) -> None:
    service = RateLimitsService(session)
    for _ in range(3):
        await service.use(LIMIT.of("ana"))

    with pytest.raises(TooManyAttemptsError) as raised:
        await service.use(LIMIT.of("ana"))
    assert 290 < int(raised.value.headers["Retry-After"]) <= 300
    # Somebody else has uses of their own.
    await service.use(LIMIT.of("eva"))

    await time_passes(session, timedelta(minutes=5))
    await service.use(LIMIT.of("ana"))
    with pytest.raises(TooManyAttemptsError):
        await service.use(LIMIT.of("ana"))

    # After a long time there are 3 again, not more.
    await time_passes(session, timedelta(days=1))
    for _ in range(3):
        await service.use(LIMIT.of("ana"))
    with pytest.raises(TooManyAttemptsError):
        await service.use(LIMIT.of("ana"))


async def test_a_refusal_takes_nothing_from_the_other_limits(session: AsyncSession) -> None:
    service = RateLimitsService(session)
    other = Limit("other", uses=1, every=timedelta(minutes=1))
    for _ in range(3):
        await service.use(LIMIT.of("ana"))

    for _ in range(2):
        with pytest.raises(TooManyAttemptsError):
            await service.use(LIMIT.of("ana"), other.of("ana"))

    await service.use(other.of("ana"))


async def test_what_is_given_back_can_be_used_again(session: AsyncSession) -> None:
    service = RateLimitsService(session)
    for _ in range(10):
        await service.use(LIMIT.of("ana"))
        await service.give_back(LIMIT.of("ana"))


async def test_finished_limits_are_erased(session: AsyncSession) -> None:
    service = RateLimitsService(session)
    await service.use(LIMIT.of("ana"))
    await time_passes(session, timedelta(minutes=5))

    await service.use(LIMIT.of("eva"))

    assert len((await session.exec(select(RateLimit))).all()) == 1


async def test_no_address_is_stored(client: AsyncClient, session: AsyncSession) -> None:
    await sign_in(client)

    keys = (await session.exec(select(RateLimit.key))).all()
    assert len(keys) == 3
    assert all(len(key) == 64 and int(key, 16) for key in keys)


# --- Signing in ---


async def test_guessing_a_password_is_stopped(client: AsyncClient, session: AsyncSession) -> None:
    await sign_up(client)
    for _ in range(10):
        assert (await sign_in(client, password="wrong")).status_code == 401

    # Not even the right one, or the answer would tell a guess apart.
    assert_too_many(await sign_in(client), at_most=timedelta(minutes=5))

    await time_passes(session, timedelta(minutes=5))
    assert (await sign_in(client)).status_code == 201


async def test_the_limit_does_not_tell_whether_an_account_exists(client: AsyncClient) -> None:
    await sign_up(client)

    answers = {}
    for email in (EMAIL, "nobody@example.com"):
        responses = [await sign_in(client, email=email, password="wrong") for _ in range(12)]
        answers[email] = [(response.status_code, response.json()) for response in responses]

    assert answers[EMAIL] == answers["nobody@example.com"]
    assert [status for status, _ in answers[EMAIL]] == [401] * 10 + [429] * 2


async def test_capital_letters_are_no_way_around_the_limit(client: AsyncClient) -> None:
    for email in ("ana@example.com", "ANA@example.com") * 5:
        await sign_in(client, email=email)

    assert (await sign_in(client, email="Ana@Example.com")).status_code == 429


async def test_signing_in_does_not_use_the_limit(client: AsyncClient) -> None:
    await sign_up(client)

    for _ in range(60):
        assert (await sign_in(client)).status_code == 201


async def test_somebody_elsewhere_cannot_lock_a_person_out(
    client: AsyncClient, new_device: NewDevice
) -> None:
    await sign_up(client)
    attacker = new_device(ip="203.0.113.9")
    for _ in range(15):
        response = await sign_in(attacker, password="wrong")
    assert response.status_code == 429

    assert (await sign_in(client)).status_code == 201


async def test_guesses_from_many_networks_are_stopped(
    client: AsyncClient, new_device: NewDevice
) -> None:
    await sign_up(client)
    for n in range(10):
        attacker = new_device(ip=f"203.0.113.{n}")
        for _ in range(10):
            assert (await sign_in(attacker, password="wrong")).status_code == 401

    response = await sign_in(new_device(ip="203.0.113.99"), password="wrong")

    assert_too_many(response, at_most=timedelta(minutes=1))


async def test_trying_one_password_on_many_addresses_is_stopped(client: AsyncClient) -> None:
    for n in range(50):
        assert (await sign_in(client, email=f"{n}@example.com")).status_code == 401

    assert_too_many(await sign_in(client, email="51@example.com"), at_most=timedelta(minutes=1))


async def test_guesses_at_the_same_time_do_not_get_past_the_limit(
    parallel_client: AsyncClient,
) -> None:
    responses = await asyncio.gather(
        *(sign_in(parallel_client, password="wrong") for _ in range(30))
    )

    statuses = [response.status_code for response in responses]
    assert (statuses.count(401), statuses.count(429)) == (10, 20)


async def test_different_people_at_the_same_time_do_not_block_each_other(
    parallel_client: AsyncClient,
) -> None:
    # Each one uses three limits, and they share one of them.
    responses = await asyncio.gather(
        *(sign_in(parallel_client, email=f"{n % 8}@example.com") for n in range(40))
    )

    assert [response.status_code for response in responses] == [401] * 40


# --- Codes ---


async def test_an_inbox_is_not_flooded(
    client: AsyncClient, inbox: Inbox, new_device: NewDevice, session: AsyncSession
) -> None:
    # Different sign-ups and different networks, always the same address.
    sign_up_id = (await sign_up(client)).json()["sign_up_id"]
    for n in range(4):
        assert (await sign_up(new_device(ip=f"203.0.113.{n}"))).status_code == 201

    assert_too_many(await sign_up(new_device(ip="203.0.113.9")), at_most=timedelta(minutes=30))
    new_code = await ask_for_new_code(client, sign_up_id)
    assert_too_many(new_code, at_most=timedelta(minutes=30))
    assert len(inbox.messages) == 5

    # Another address is free to sign up, and this one is later.
    assert (await sign_up(client, email="eva@example.com")).status_code == 201
    await time_passes(session, timedelta(minutes=30))
    assert (await sign_up(client)).status_code == 201


async def test_correcting_the_address_is_no_way_to_send_many_emails(
    client: AsyncClient, inbox: Inbox
) -> None:
    sign_up_id = (await sign_up(client)).json()["sign_up_id"]
    for n in range(19):
        response = await ask_for_new_code(client, sign_up_id, email=f"{n}@example.com")
        assert response.status_code == 200

    response = await ask_for_new_code(client, sign_up_id, email="x@example.com")

    assert_too_many(response, at_most=timedelta(minutes=5))
    assert len(inbox.messages) == 20


async def test_an_email_that_was_not_sent_does_not_count(client: AsyncClient, inbox: Inbox) -> None:
    inbox.is_down = True
    for _ in range(8):
        assert (await sign_up(client)).status_code == 503

    inbox.is_down = False
    assert (await sign_up(client)).status_code == 201


async def test_trying_codes_is_stopped(client: AsyncClient, inbox: Inbox) -> None:
    codes = {}
    for n in range(5):
        email = f"{n}@example.com"
        sign_up_id = (await sign_up(client, email=email)).json()["sign_up_id"]
        codes[sign_up_id] = inbox.last_code(email)
    for sign_up_id in list(codes)[:4]:
        for _ in range(5):
            response = await confirm(client, sign_up_id, wrong(codes[sign_up_id]))
            assert response.status_code == 400

    last = list(codes)[-1]

    assert_too_many(await confirm(client, last, codes[last]), at_most=timedelta(minutes=5))


async def test_the_codes_of_an_account_have_the_same_limits(
    client: AsyncClient, inbox: Inbox, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(settings, "email_confirmation", False)
    headers = bearer((await sign_up(client)).json())
    monkeypatch.setattr(settings, "email_confirmation", None)
    url = "/account/email-confirmation"

    for _ in range(5):
        assert (await client.post(f"{url}/code", headers=headers)).status_code == 200
    refused = await client.post(f"{url}/code", headers=headers)
    assert_too_many(refused, at_most=timedelta(minutes=30))

    data = {"code": wrong(inbox.last_code())}
    for _ in range(20):
        assert (await client.post(url, headers=headers, json=data)).status_code == 400
    refused = await client.post(url, headers=headers, json=data)
    assert_too_many(refused, at_most=timedelta(minutes=5))
    # The rest of the account keeps working.
    assert (await client.get("/account", headers=headers)).status_code == 200


# --- Where a request comes from ---


async def test_a_header_cannot_change_where_a_request_comes_from(
    client: AsyncClient, caplog: pytest.LogCaptureFixture
) -> None:
    network._warn_about_proxy.cache_clear()
    for n in range(10):
        client.headers["X-Forwarded-For"] = f"203.0.113.{n}"
        await sign_in(client, password="wrong")

    client.headers["X-Forwarded-For"] = "203.0.113.99"

    assert (await sign_in(client, password="wrong")).status_code == 429
    warnings = [r for r in caplog.records if "FORWARDED_ALLOW_IPS" in r.getMessage()]
    assert len(warnings) == 1


def test_no_limit_makes_a_person_wait_longer_than_half_an_hour() -> None:
    everything = [*vars(code_limits).values(), *vars(password_limits).values()]
    all_limits = [limit for limit in everything if isinstance(limit, Limit)]

    assert len(all_limits) == 6
    assert max(limit.every for limit in all_limits) == timedelta(minutes=30)
