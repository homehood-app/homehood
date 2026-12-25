from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.clock import utc_now
from src.core.database.session import release_connection
from src.modules.accounts.entities import Account
from src.modules.accounts.exceptions import EmailInUseError


class AccountsService:
    """Finds and changes accounts. Its callers commit, as part of what they are doing."""

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def find_by_email(self, email: str) -> Account | None:
        return (await self.session.exec(select(Account).where(Account.email == email))).first()

    async def check_email_is_free(self, email: str) -> None:
        """Raise EmailInUseError when an address has an account. It ends the transaction."""
        if await self.find_by_email(email) is not None:
            raise EmailInUseError
        await release_connection(self.session)

    async def create(self, account: Account) -> None:
        self.session.add(account)
        try:
            await self.session.flush()
        except IntegrityError:
            # Somebody else got the address after the check. Only the database can tell.
            await self.session.rollback()
            raise EmailInUseError from None

    async def lock(self, account_id: UUID) -> Account:
        """Get an account as it is now, and keep other requests from changing it."""
        statement = (
            select(Account)
            .where(Account.id == account_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        return (await self.session.exec(statement)).one()

    def mark_email_confirmed(self, account: Account) -> None:
        account.email_confirmed_at = utc_now()
        self.session.add(account)
