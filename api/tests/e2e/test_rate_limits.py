from datetime import timedelta

import pytest
from sqlmodel import col, select, update
from sqlmodel.ext.asyncio.session import AsyncSession

from src.modules.rate_limits.entities import RateLimit
from src.modules.rate_limits.exceptions import TooManyAttemptsError
from src.modules.rate_limits.service import Limit, RateLimitsService

LIMIT = Limit("test", uses=3, every=timedelta(minutes=5))


async def time_passes(session: AsyncSession, time: timedelta) -> None:
    await session.exec(update(RateLimit).values(restored_at=col(RateLimit.restored_at) - time))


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
