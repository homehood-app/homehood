from typing import Annotated, assert_never

from fastapi import Depends

from src.core.config import Settings, settings
from src.integrations.email.client import EmailClient
from src.integrations.email.providers.base import EmailProvider
from src.integrations.email.providers.smtp import SmtpEmailProvider


def create_email_provider(settings: Settings) -> EmailProvider | None:
    """Build the provider that EMAIL_PROVIDER names, or none when it is not set."""
    match settings.email_provider:
        case None:
            return None
        case "smtp":
            return SmtpEmailProvider(settings)
        # Makes the type checker point here when a provider has no case.
        case name:
            assert_never(name)


def get_email_client() -> EmailClient:
    return EmailClient(provider=create_email_provider(settings), sender=settings.email_from)


EmailClientDep = Annotated[EmailClient, Depends(get_email_client)]
