from email.headerregistry import Address
from email.message import EmailMessage
from email.utils import localtime, make_msgid

from src.core.exceptions import EmailNotSentError
from src.core.logging import get_logger
from src.integrations.email.providers.base import EmailDeliveryError, EmailProvider

logger = get_logger(__name__)


class EmailDisabledError(RuntimeError):
    """Something tried to send an email in an installation that sends none.

    This is a mistake in the code, not something a client can fix: check
    `settings.sends_email` before sending.
    """

    def __init__(self) -> None:
        super().__init__("This installation does not send email: EMAIL_PROVIDER is not set.")


class EmailClient:
    """Writes the emails Homehood sends, and hands them to the provider that delivers them.

    Without a provider, the installation sends no email.
    """

    def __init__(self, *, provider: EmailProvider | None, sender: str | None) -> None:
        self.provider = provider
        self.sender = sender

    async def send(self, *, to: str, subject: str, text: str, html: str | None = None) -> None:
        """Send a message to one address, and return once the provider has accepted it.

        Raise EmailNotSentError when it cannot be sent, and EmailDisabledError when the
        installation sends no email.
        """
        if self.provider is None:
            raise EmailDisabledError

        try:
            message = self._build_message(to=to, subject=subject, text=text, html=html)
            await self.provider.deliver(message)
        except EmailDeliveryError as error:
            logger.error("Could not send an email: %s", error)
            raise EmailNotSentError from None
        # A message that cannot be built, or an error the provider did not expect. The text of
        # these can hold the recipient's address, so neither the log nor the traceback shows it.
        except Exception as error:
            logger.error("Could not send an email: %s", type(error).__name__)
            raise EmailNotSentError from None

    def _build_message(self, *, to: str, subject: str, text: str, html: str | None) -> EmailMessage:
        message = EmailMessage()
        message["From"] = self.sender
        # An Address holds exactly one address, so `to` can never add recipients or headers.
        message["To"] = Address(addr_spec=to)
        message["Subject"] = subject
        message["Date"] = localtime()
        message["Message-ID"] = make_msgid(domain=message["From"].addresses[0].domain)
        message.set_content(text)
        if html is not None:
            message.add_alternative(html, subtype="html")
        return message
