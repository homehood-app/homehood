from dataclasses import dataclass
from datetime import timedelta
from uuid import UUID

from sqlmodel import col, delete, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.clock import utc_now
from src.core.config import Settings
from src.core.i18n.language import Language
from src.core.security.passwords import hash_password
from src.modules.accounts.entities import Account
from src.modules.accounts.service import AccountsService
from src.modules.auth.confirmation_codes.limits import (
    ASK_FOR_CODE_FROM_NETWORK,
    TRY_CODE_FROM_NETWORK,
)
from src.modules.auth.confirmation_codes.service import (
    CodeOwner,
    ConfirmationCodesService,
    SentCode,
)
from src.modules.auth.sessions.service import Device, OpenedSession, SessionsService
from src.modules.auth.sign_up.entities import PendingSignUp
from src.modules.auth.sign_up.exceptions import SignUpNotFoundError
from src.modules.auth.sign_up.requests import SignUpRequest
from src.modules.rate_limits.service import RateLimitsService

# How long a person can come back to a sign-up they did not confirm. Then it is erased.
LIFETIME = timedelta(hours=24)


@dataclass(frozen=True)
class WaitingForCode:
    sign_up_id: UUID
    sent: SentCode


class SignUpService:
    """Turns whoever signs up into an account, once their address is confirmed if need be."""

    def __init__(
        self,
        session: AsyncSession,
        *,
        accounts: AccountsService,
        sessions: SessionsService,
        codes: ConfirmationCodesService,
        rate_limits: RateLimitsService,
        settings: Settings,
    ) -> None:
        self.session = session
        self.accounts = accounts
        self.sessions = sessions
        self.codes = codes
        self.rate_limits = rate_limits
        self.settings = settings

    async def start(
        self, data: SignUpRequest, device: Device, network: str, language: Language
    ) -> OpenedSession | WaitingForCode:
        """Create an account, or the sign-up that becomes one once its code is confirmed."""
        await self.rate_limits.use(ASK_FOR_CODE_FROM_NETWORK.of(network))
        await self.accounts.check_email_is_free(data.email)
        password_hash = await hash_password(data.password.get_secret_value())

        if not self.settings.confirms_email:
            account = Account(name=data.name, email=data.email, password_hash=password_hash)
            await self.accounts.create(account)
            return await self.sessions.start(account, device)

        sign_up = PendingSignUp(name=data.name, email=data.email, password_hash=password_hash)
        # Nothing is saved when the email cannot be sent, so the person just tries again.
        code = await self.codes.send(to=sign_up.email, language=language)
        await self._erase_old()
        self.session.add(sign_up)
        return await self._wait_for(code, sign_up)

    async def send_new_code(
        self, sign_up_id: UUID, email: str | None, network: str, language: Language
    ) -> WaitingForCode:
        """Send another code, to the same address or to a corrected one."""
        await self.rate_limits.use(ASK_FOR_CODE_FROM_NETWORK.of(network))
        sign_up = await self._lock(sign_up_id)
        email = email or sign_up.email
        await self.accounts.check_email_is_free(email)

        # The previous code keeps working until the new one is sent.
        code = await self.codes.send(to=email, language=language)
        sign_up = await self._lock(sign_up_id)
        sign_up.email = email
        self.session.add(sign_up)
        return await self._wait_for(code, sign_up)

    async def confirm(
        self, sign_up_id: UUID, code: str, device: Device, network: str
    ) -> OpenedSession:
        """Turn a sign-up into an account, and sign the device in to it."""
        attempt = TRY_CODE_FROM_NETWORK.of(network)
        await self.rate_limits.use(attempt)
        sign_up = await self._lock(sign_up_id)
        await self.codes.spend(code, owner=CodeOwner.sign_up(sign_up.id))
        await self.rate_limits.give_back(attempt)
        account = Account(
            name=sign_up.name,
            email=sign_up.email,
            password_hash=sign_up.password_hash,
            email_confirmed_at=utc_now(),
        )
        await self.session.delete(sign_up)
        await self.accounts.create(account)
        return await self.sessions.start(account, device)

    async def _wait_for(self, code: str, sign_up: PendingSignUp) -> WaitingForCode:
        """Save a sign-up with the code that was sent to it."""
        owner = CodeOwner.sign_up(sign_up.id)
        sent = await self.codes.save(code, owner=owner, email=sign_up.email)
        await self.session.commit()
        return WaitingForCode(sign_up.id, sent)

    async def _lock(self, sign_up_id: UUID) -> PendingSignUp:
        """Get a sign-up that can still be confirmed, and keep other requests from changing it."""
        statement = (
            select(PendingSignUp)
            .where(
                PendingSignUp.id == sign_up_id,
                PendingSignUp.created_at > utc_now() - LIFETIME,
            )
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        sign_up = (await self.session.exec(statement)).first()
        if sign_up is None:
            raise SignUpNotFoundError
        return sign_up

    async def _erase_old(self) -> None:
        """Erase the sign-ups nobody confirmed: they hold a name, an address and a password."""
        limit = utc_now() - LIFETIME
        await self.session.exec(delete(PendingSignUp).where(col(PendingSignUp.created_at) <= limit))
