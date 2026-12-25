import asyncio
from email.message import EmailMessage

import aiosmtplib

from src.core.config import Settings
from src.integrations.email.exceptions import EmailDeliveryError
from src.integrations.email.providers.base import EmailProvider


class SmtpEmailProvider(EmailProvider):
    """Delivers email through the SMTP server in the settings, one connection per message."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    async def deliver(self, message: EmailMessage) -> None:
        settings = self.settings
        password = settings.smtp_password
        try:
            # The library's timeout covers each step. This one covers all of them together.
            async with asyncio.timeout(settings.smtp_timeout_seconds):
                await aiosmtplib.send(
                    message,
                    hostname=settings.smtp_host,
                    port=settings.smtp_port,
                    username=settings.smtp_username,
                    password=password.get_secret_value() if password else None,
                    use_tls=settings.smtp_security == "tls",
                    # Always explicit: left out, the library goes on without encryption when
                    # the server does not offer it.
                    start_tls=settings.smtp_security == "starttls",
                    timeout=settings.smtp_timeout_seconds,
                )
        # The library and the network each raise their own errors, and any of them means the
        # same thing here. Their text can hold the recipient's address, so it is left out.
        except Exception as error:
            raise EmailDeliveryError(
                f"{settings.smtp_host}:{settings.smtp_port}: {_describe(error)}"
            ) from None


def _describe(error: Exception) -> str:
    """Name an error, its SMTP code and its cause, without the text that came with it."""
    description = type(error).__name__
    if isinstance(error, aiosmtplib.SMTPRecipientsRefused):
        description += f" ({', '.join(str(refused.code) for refused in error.recipients)})"
    elif isinstance(error, aiosmtplib.SMTPResponseException):
        description += f" ({error.code})"
    if error.__cause__ is not None:
        description += f", caused by {type(error.__cause__).__name__}"
    return description
