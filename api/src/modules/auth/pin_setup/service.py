from sqlmodel.ext.asyncio.session import AsyncSession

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
