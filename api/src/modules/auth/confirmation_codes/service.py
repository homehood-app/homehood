from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Self
from uuid import UUID

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.clock import utc_now
from src.core.i18n.language import Language
from src.core.security.hashes import same_hash
from src.integrations.email.client import EmailClient
from src.integrations.email.exceptions import EmailNotSentError
from src.modules.auth.confirmation_codes.codes import create_code, hash_code
from src.modules.auth.confirmation_codes.emails import send_confirmation_code
from src.modules.auth.confirmation_codes.entities import ConfirmationCode
from src.modules.auth.confirmation_codes.exceptions import WrongCodeError
from src.modules.auth.confirmation_codes.limits import CODE_TO_ADDRESS
from src.modules.rate_limits.service import RateLimitsService

LIFETIME = timedelta(minutes=15)
MAX_WRONG_TRIES = 5


@dataclass(frozen=True)
class CodeOwner:
    """What a code confirms the address of: a sign-up or an account."""

    pending_sign_up_id: UUID | None = None
    account_id: UUID | None = None

    @classmethod
    def sign_up(cls, sign_up_id: UUID) -> Self:
        return cls(pending_sign_up_id=sign_up_id)

    @classmethod
    def account(cls, account_id: UUID) -> Self:
        return cls(account_id=account_id)

    @property
    def id(self) -> UUID:
        owner_id = self.pending_sign_up_id or self.account_id
        assert owner_id is not None
        return owner_id


@dataclass(frozen=True)
class SentCode:
    email: str
    expires_at: datetime


class ConfirmationCodesService:
    """Sends codes and checks them, for whatever they confirm.

    A new code is sent first and saved after, so the previous one works until then. Whoever calls
    `save` and `spend` has locked the owner of the code, and commits.
    """

    def __init__(
        self, session: AsyncSession, *, rate_limits: RateLimitsService, email_client: EmailClient
    ) -> None:
        self.session = session
        self.rate_limits = rate_limits
        self.email_client = email_client

    async def send(self, *, to: str, language: Language) -> str:
        """Send a new code to an address. It works once it is saved."""
        use = CODE_TO_ADDRESS.of(to)
        await self.rate_limits.use(use)
        code = create_code()
        try:
            await send_confirmation_code(
                self.email_client,
                to=to,
                code=code,
                minutes=LIFETIME // timedelta(minutes=1),
                language=language,
            )
        except EmailNotSentError:
            # Nothing reached the address, and the person has to be able to try again.
            await self.rate_limits.give_back(use)
            await self.session.commit()
            raise
        return code

    async def save(self, code: str, *, owner: CodeOwner, email: str) -> SentCode:
        """Make a code that was sent the only one that works for its owner."""
        code_hash = hash_code(code, owner_id=owner.id)
        expires_at = utc_now() + LIFETIME
        row = await self._find(owner)
        if row is None:
            row = ConfirmationCode(
                pending_sign_up_id=owner.pending_sign_up_id,
                account_id=owner.account_id,
                code_hash=code_hash,
                expires_at=expires_at,
            )
        row.code_hash = code_hash
        row.expires_at = expires_at
        row.wrong_tries = 0
        self.session.add(row)
        return SentCode(email, expires_at)

    async def spend(self, code: str, *, owner: CodeOwner) -> None:
        """Use a code up, or raise WrongCodeError."""
        row = await self._find(owner)
        if row is None or row.expires_at <= utc_now() or row.wrong_tries >= MAX_WRONG_TRIES:
            raise WrongCodeError
        if not same_hash(row.code_hash, hash_code(code, owner_id=owner.id)):
            row.wrong_tries += 1
            self.session.add(row)
            await self.session.commit()
            raise WrongCodeError
        await self.session.delete(row)

    async def _find(self, owner: CodeOwner) -> ConfirmationCode | None:
        belongs = (
            ConfirmationCode.account_id == owner.account_id
            if owner.account_id is not None
            else ConfirmationCode.pending_sign_up_id == owner.pending_sign_up_id
        )
        statement = (
            select(ConfirmationCode).where(belongs).execution_options(populate_existing=True)
        )
        return (await self.session.exec(statement)).first()
