from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import timedelta
from uuid import UUID, uuid4

from sqlalchemy.exc import IntegrityError
from sqlmodel import col, select, update
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.clock import utc_now
from src.core.database.session import release_connection
from src.core.errors.exceptions import UnauthorizedError
from src.core.security.codes import hash_pin
from src.core.security.hashes import same_hash
from src.core.security.tokens import create_pin_key
from src.modules.auth.passwords.service import PasswordsService
from src.modules.auth.pins.entities import Pin
from src.modules.auth.pins.exceptions import (
    NoPinError,
    PinAlreadyOnError,
    PinBlockedError,
    PinRequiredError,
    WrongPasswordError,
    WrongPinError,
)
from src.modules.auth.pins.requests import ChangePinRequest, PinOrPasswordRequest

MAX_WRONG_TRIES = 5
# How long an account stays open while nobody uses it.
IDLE_LIMIT = timedelta(minutes=5)


@dataclass(frozen=True)
class Opening:
    """An account with a PIN, open on a device until somebody closes it or nobody uses it."""

    id: UUID
    # What the client sends to refresh, to show that it is the one that opened the account.
    key: str = field(repr=False)


class PinsService:
    """Keeps the PINs, and says which sessions are open. It knows only the ids of the sessions.

    `turn_on`, `change` and `turn_off` are for the routes, and commit. The others are for whoever
    changes a session, and the caller commits. A session is always locked before its PIN.
    """

    def __init__(self, session: AsyncSession, *, passwords: PasswordsService) -> None:
        self.session = session
        self.passwords = passwords

    async def turn_on(self, session_id: UUID, digits: str) -> Opening:
        """Protect a session with a PIN, and leave it open for whoever did it."""
        pin = Pin(session_id=session_id, pin_hash="")
        pin.pin_hash = hash_pin(digits, owner_id=pin.id)
        opening = self.open(pin)
        try:
            await self.session.commit()
        except IntegrityError:
            # Only the database can tell that there is one PIN for each session.
            await self.session.rollback()
            if await self.lock(session_id) is not None:
                raise PinAlreadyOnError from None
            # The device was signed out meanwhile.
            raise UnauthorizedError from None
        return opening

    async def change(
        self, session_id: UUID, email: str, data: ChangePinRequest, network: str
    ) -> None:
        """Choose another PIN, with the current one or the password."""
        pin = await self.check(session_id, email, data, network)
        pin.pin_hash = hash_pin(data.new_pin, owner_id=pin.id)
        self.session.add(pin)
        await self.session.commit()

    async def turn_off(
        self, session_id: UUID, email: str, proof: PinOrPasswordRequest, network: str
    ) -> None:
        """Remove the PIN, with the current one or the password."""
        await self.session.delete(await self.check(session_id, email, proof, network))
        await self.session.commit()

    async def lock(self, session_id: UUID) -> Pin | None:
        """Get the PIN of a session as it is now, and keep other requests from changing it."""
        statement = (
            select(Pin)
            .where(Pin.session_id == session_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        return (await self.session.exec(statement)).first()

    async def check(
        self, session_id: UUID, email: str, proof: PinOrPasswordRequest, network: str
    ) -> Pin:
        """Check the PIN of a session or the password of its account, and leave the PIN locked.

        Raise WrongPinError, PinBlockedError, WrongPasswordError, or NoPinError when there is no
        PIN. The password ends the transaction, and what was locked in it.
        """
        pin = await self._get(session_id)
        if proof.pin is not None:
            await self._check_digits(pin, proof.pin)
            return pin
        assert proof.password is not None
        # Checking a password is slow and waits for the limits, so nothing stays locked.
        await release_connection(self.session)
        if await self.passwords.find_account(email, proof.password, network) is None:
            raise WrongPasswordError
        pin = await self._get(session_id)
        # The password also makes a PIN work again after too many wrong ones.
        pin.wrong_tries = 0
        self.session.add(pin)
        return pin

    def open(self, pin: Pin) -> Opening:
        """Open a session, or join the opening it already has: another tab may be using it."""
        if pin.opening_id is None or not self.is_open(pin):
            pin.opening_id = uuid4()
        pin.last_active_at = utc_now()
        self.session.add(pin)
        return Opening(pin.opening_id, create_pin_key(pin.opening_id))

    def close(self, pin: Pin) -> None:
        """Ask for the PIN again. The key and the access tokens of the opening stop working."""
        pin.opening_id = None
        self.session.add(pin)

    async def keep_open(self, pin: Pin) -> None:
        """Start the time without use again, unless somebody closed the session meanwhile."""
        await self.session.exec(
            update(Pin)
            .where(col(Pin.id) == pin.id, col(Pin.opening_id) == pin.opening_id)
            .values(last_active_at=utc_now())
        )

    async def move(self, old_session_ids: Sequence[UUID], new_session_id: UUID) -> Opening | None:
        """Take the PIN of a session to the one that takes its place, already open.

        Whoever signs in has just given the password.
        """
        statement = (
            select(Pin)
            .where(col(Pin.session_id).in_(old_session_ids))
            .order_by(col(Pin.session_id).desc())
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        pin = (await self.session.exec(statement)).first()
        if pin is None:
            return None
        pin.session_id = new_session_id
        pin.wrong_tries = 0
        # What was open in the old session ends with it.
        self.close(pin)
        return self.open(pin)

    def is_open(self, pin: Pin | None) -> bool:
        """Say whether a session can be used. Without a PIN, it always can."""
        if pin is None:
            return True
        return pin.opening_id is not None and utc_now() - pin.last_active_at < IDLE_LIMIT

    def check_opening(self, pin: Pin | None, opening_id: UUID | None) -> None:
        """Raise PinRequiredError unless a session is open, and by this opening."""
        if pin is not None and not (self.is_open(pin) and pin.opening_id == opening_id):
            raise PinRequiredError

    def check_key(self, pin: Pin | None, key: str | None) -> Opening | None:
        """Find what a key opened. Raise PinRequiredError when it opens nothing now."""
        if pin is None:
            return None
        if pin.opening_id is None or not self.is_open(pin):
            raise PinRequiredError
        opening = Opening(pin.opening_id, create_pin_key(pin.opening_id))
        if not same_hash(opening.key, key or ""):
            raise PinRequiredError
        return opening

    async def _get(self, session_id: UUID) -> Pin:
        pin = await self.lock(session_id)
        if pin is None:
            raise NoPinError
        return pin

    async def _check_digits(self, pin: Pin, digits: str) -> None:
        """Check a PIN that is locked, so that every wrong one counts."""
        if pin.wrong_tries >= MAX_WRONG_TRIES:
            raise PinBlockedError
        is_right = same_hash(pin.pin_hash, hash_pin(digits, owner_id=pin.id))
        pin.wrong_tries = 0 if is_right else pin.wrong_tries + 1
        self.session.add(pin)
        if is_right:
            return
        await self.session.commit()
        raise PinBlockedError if pin.wrong_tries >= MAX_WRONG_TRIES else WrongPinError
