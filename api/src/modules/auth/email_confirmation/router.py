from fastapi import APIRouter

from src.core.errors.contract import errors
from src.core.errors.exceptions import InvalidRequestError
from src.core.i18n.language import LanguageDep
from src.core.network import NetworkDep
from src.integrations.email.exceptions import EmailNotSentError
from src.modules.accounts.resources import AccountResource
from src.modules.auth.confirmation_codes.exceptions import WrongCodeError
from src.modules.auth.confirmation_codes.requests import CodeRequest
from src.modules.auth.email_confirmation.dependencies import EmailConfirmationServiceDep
from src.modules.auth.email_confirmation.exceptions import (
    EmailAlreadyConfirmedError,
    EmailConfirmationOffError,
)
from src.modules.auth.email_confirmation.resources import SentCodeResource
from src.modules.auth.sessions.dependencies import ACCOUNT_IN_USE, CurrentAccountDep
from src.modules.rate_limits.exceptions import TooManyAttemptsError

router = APIRouter(prefix="/account/email-confirmation", tags=["Email confirmation"])

NOTHING_TO_CONFIRM = (EmailAlreadyConfirmedError, EmailConfirmationOffError)


@router.post(
    "/code",
    summary="Send a code to the account's address",
    responses=errors(*ACCOUNT_IN_USE, *NOTHING_TO_CONFIRM, TooManyAttemptsError, EmailNotSentError),
)
async def send_email_confirmation_code(
    account: CurrentAccountDep,
    network: NetworkDep,
    language: LanguageDep,
    service: EmailConfirmationServiceDep,
) -> SentCodeResource:
    """Send a code to the address of the account. The last one stops working."""
    return SentCodeResource.of(await service.send_code(account, network, language))


@router.post(
    "",
    summary="Confirm the account's address",
    responses=errors(
        WrongCodeError,
        *ACCOUNT_IN_USE,
        *NOTHING_TO_CONFIRM,
        InvalidRequestError,
        TooManyAttemptsError,
    ),
)
async def confirm_email(
    data: CodeRequest,
    account: CurrentAccountDep,
    network: NetworkDep,
    service: EmailConfirmationServiceDep,
) -> AccountResource:
    """Confirm the address of the account with the code that was sent to it."""
    return AccountResource.of(await service.confirm(account, data.code, network))
