from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.config import Settings
from src.core.i18n.language import Language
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
from src.modules.auth.email_confirmation.exceptions import (
    EmailAlreadyConfirmedError,
    EmailConfirmationOffError,
)
from src.modules.rate_limits.service import RateLimitsService


class EmailConfirmationService:
    """Confirms the address of an account that already exists."""

    def __init__(
        self,
        session: AsyncSession,
        *,
        accounts: AccountsService,
        codes: ConfirmationCodesService,
        rate_limits: RateLimitsService,
        settings: Settings,
    ) -> None:
        self.session = session
        self.accounts = accounts
        self.codes = codes
        self.rate_limits = rate_limits
        self.settings = settings

    async def send_code(self, account: Account, network: str, language: Language) -> SentCode:
        """Send a code to the address of the account."""
        self._check_can_confirm(account)
        await self.rate_limits.use(ASK_FOR_CODE_FROM_NETWORK.of(network))

        code = await self.codes.send(to=account.email, language=language)
        account = await self.accounts.lock(account.id)
        sent = await self.codes.save(code, owner=CodeOwner.account(account.id), email=account.email)
        await self.session.commit()
        return sent

    async def confirm(self, account: Account, code: str, network: str) -> Account:
        """Confirm the address with the code that was sent to it."""
        attempt = TRY_CODE_FROM_NETWORK.of(network)
        await self.rate_limits.use(attempt)
        account = await self.accounts.lock(account.id)
        self._check_can_confirm(account)
        await self.codes.spend(code, owner=CodeOwner.account(account.id))
        await self.rate_limits.give_back(attempt)
        self.accounts.mark_email_confirmed(account)
        await self.session.commit()
        return account

    def _check_can_confirm(self, account: Account) -> None:
        if not self.settings.confirms_email:
            raise EmailConfirmationOffError
        if account.email_confirmed_at is not None:
            raise EmailAlreadyConfirmedError
