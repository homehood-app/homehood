from datetime import timedelta

import pytest
from httpx import AsyncClient, Response
from sqlmodel import col, select, update
from sqlmodel.ext.asyncio.session import AsyncSession

from src.modules.auth.confirmation_codes import limits as code_limits
from src.modules.rate_limits.entities import RateLimit
from src.modules.rate_limits.exceptions import TooManyAttemptsError
from src.modules.rate_limits.service import Limit, RateLimitsService
from tests.e2e.conftest import NewDevice
from tests.e2e.helpers import (
    Inbox,
    ask_for_new_code,
    confirm,
    error_code,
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


async def test_no_address_is_stored(session: AsyncSession) -> None:
    await RateLimitsService(session).use(LIMIT.of("ana@example.com"))

    key = (await session.exec(select(RateLimit.key))).one()
    assert len(key) == 64
    assert int(key, 16)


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


def test_no_limit_makes_a_person_wait_longer_than_half_an_hour() -> None:
    all_limits = [limit for limit in vars(code_limits).values() if isinstance(limit, Limit)]

    assert len(all_limits) == 3
    assert max(limit.every for limit in all_limits) == timedelta(minutes=30)
