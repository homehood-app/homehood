"""Limits on how often something can be tried, counted in the database."""

from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from sqlalchemy import func
from sqlalchemy.dialects.postgresql import insert
from sqlmodel import col, delete, select, update
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.security.hashes import keyed_hash
from src.modules.rate_limits.entities import RateLimit
from src.modules.rate_limits.exceptions import TooManyAttemptsError

# How many finished limits each request erases, so none of them pays for all the others.
ERASED_PER_REQUEST = 100


@dataclass(frozen=True)
class Limit:
    """Something that can be done `uses` times in a row, and gets one more use `every` so often.

    Uses come back one at a time, so whoever runs out waits for one of them, not for them all.
    """

    name: str
    uses: int
    every: timedelta

    def of(self, *who: str) -> LimitUse:
        return LimitUse(self, key=keyed_hash("limit", self.name, *who))


@dataclass(frozen=True)
class LimitUse:
    """One use of a limit, by somebody."""

    limit: Limit
    key: str


class RateLimitsService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def use(self, *uses: LimitUse) -> None:
        """Take one use of each limit and save it, or raise TooManyAttemptsError and take none.

        Call it before the work it protects, and before changing anything else: it ends the
        transaction. Then no number of simultaneous requests gets past the limit.
        """
        now = datetime.now(UTC)
        waits: list[timedelta] = []
        # Always in the same order, so two requests never wait for each other.
        for use in sorted(uses, key=lambda use: use.key):
            every = use.limit.every
            # The latest the last use can come back while there is still one left to take.
            latest = now + every * (use.limit.uses - 1)
            statement = (
                insert(RateLimit)
                .values(key=use.key, restored_at=now + every)
                .on_conflict_do_update(
                    index_elements=[col(RateLimit.key)],
                    set_={"restored_at": func.greatest(col(RateLimit.restored_at), now) + every},
                    where=col(RateLimit.restored_at) <= latest,
                )
                .returning(col(RateLimit.key))
            )
            if (await self.session.exec(statement)).first() is None:
                restored_at = await self.session.exec(
                    select(RateLimit.restored_at).where(RateLimit.key == use.key)
                )
                waits.append(restored_at.one() - latest)
        if waits:
            await self.session.rollback()
            raise TooManyAttemptsError(max(waits))
        await self._erase_finished(now)
        await self.session.commit()

    async def give_back(self, *uses: LimitUse) -> None:
        """Give back what was taken, when it turns out not to count. The caller commits."""
        for use in sorted(uses, key=lambda use: use.key):
            await self.session.exec(
                update(RateLimit)
                .where(col(RateLimit.key) == use.key)
                .values(restored_at=col(RateLimit.restored_at) - use.limit.every)
            )

    async def _erase_finished(self, now: datetime) -> None:
        # Rows that another request is using are skipped, and erased another time.
        finished = (
            select(RateLimit.key)
            .where(RateLimit.restored_at <= now)
            .limit(ERASED_PER_REQUEST)
            .with_for_update(skip_locked=True)
        )
        await self.session.exec(delete(RateLimit).where(col(RateLimit.key).in_(finished)))
