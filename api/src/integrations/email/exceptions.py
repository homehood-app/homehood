from src.core.errors.exceptions import ServiceUnavailableError
from src.core.i18n.texts import _


class EmailNotSentError(ServiceUnavailableError):
    code = "email_not_sent"
    message = _("We could not send the email. Try again in a little while.")


class EmailDisabledError(RuntimeError):
    """Something tried to send an email in an installation that sends none.

    This is a mistake in the code, not something a client can fix: check
    `settings.sends_email` before sending.
    """

    def __init__(self) -> None:
        super().__init__("This installation does not send email: EMAIL_PROVIDER is not set.")


class EmailDeliveryError(Exception):
    """A provider could not deliver a message.

    The reason goes to the log, so it never holds the recipient, the content or a secret.
    """
