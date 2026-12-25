from sqlmodel.ext.asyncio.session import AsyncSession

from src.modules.auth.pin_setup.requests import ChangePinRequest
from src.modules.auth.pins.exceptions import NoPinError
from src.modules.auth.pins.requests import PinOrPasswordRequest
from src.modules.auth.pins.service import PinsService
from src.modules.auth.sessions.service import OpenedSession, SessionsService, SignedIn


class PinSetupService:
    """Lets the holder of an account choose its PIN, on the device they are using."""

    def __init__(
        self, session: AsyncSession, *, pins: PinsService, sessions: SessionsService
    ) -> None:
        self.session = session
        self.pins = pins
        self.sessions = sessions

    async def turn_on(self, signed_in: SignedIn, pin: str) -> OpenedSession:
        """Protect the account on this device. It stays open for whoever turned the PIN on."""
        current = await self.sessions.lock(signed_in.session.id)
        opening = await self.pins.turn_on(current.session.id, pin)
        await self.session.commit()
        return OpenedSession(current.account, current.session, refresh_token=None, opening=opening)

    async def change(self, signed_in: SignedIn, data: ChangePinRequest, network: str) -> None:
        """Choose another PIN, with the current one or the password."""
        _check_there_is_a_pin(signed_in)
        await self.sessions.prove(signed_in, data, network)
        await self.pins.change(signed_in.session.id, data.new_pin)
        await self.session.commit()

    async def turn_off(
        self, signed_in: SignedIn, proof: PinOrPasswordRequest, network: str
    ) -> None:
        """Remove the PIN, with the current one or the password."""
        _check_there_is_a_pin(signed_in)
        await self.sessions.prove(signed_in, proof, network)
        await self.pins.turn_off(signed_in.session.id)
        await self.session.commit()


def _check_there_is_a_pin(signed_in: SignedIn) -> None:
    if signed_in.pin is None:
        raise NoPinError
