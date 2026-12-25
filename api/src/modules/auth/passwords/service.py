from pydantic import SecretStr
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.database.session import release_connection
from src.core.security.passwords import verify_password
from src.modules.accounts.entities import Account
from src.modules.accounts.service import AccountsService
from src.modules.auth.passwords.limits import (
    SIGN_IN_FROM_NETWORK,
    SIGN_IN_TO_ADDRESS,
    SIGN_IN_TO_ADDRESS_FROM_NETWORK,
)
from src.modules.rate_limits.service import RateLimitsService


class PasswordsService:
    """Checks the password of an account, with the same limits wherever somebody gives it."""

    def __init__(
        self, session: AsyncSession, *, accounts: AccountsService, rate_limits: RateLimitsService
    ) -> None:
        self.session = session
        self.accounts = accounts
        self.rate_limits = rate_limits

    async def find_account(self, email: str, password: SecretStr, network: str) -> Account | None:
        """Find the account with this address and this password. The caller commits.

        Only failures count for the limits. It ends the transaction, so call it before locking
        anything.
        """
        attempts = (
            SIGN_IN_TO_ADDRESS_FROM_NETWORK.of(email, network),
            SIGN_IN_TO_ADDRESS.of(email),
            SIGN_IN_FROM_NETWORK.of(network),
        )
        # Before looking for the account, so the answer is the same whether it exists or not.
        await self.rate_limits.use(*attempts)
        account = await self.accounts.find_by_email(email)
        await release_connection(self.session)
        password_hash = account.password_hash if account else None
        if not await verify_password(password.get_secret_value(), password_hash):
            return None
        await self.rate_limits.give_back(*attempts)
        return account
