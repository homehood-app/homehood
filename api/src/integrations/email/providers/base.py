from abc import ABC, abstractmethod
from email.message import EmailMessage


class EmailDeliveryError(Exception):
    """A provider could not deliver a message.

    The reason goes to the log, so it never holds the recipient, the content or a secret.
    """


class EmailProvider(ABC):
    """A service that delivers email. Each one the API supports is a subclass."""

    @abstractmethod
    async def deliver(self, message: EmailMessage) -> None:
        """Hand a message to the service, and return once the service has accepted it.

        Raise EmailDeliveryError when it does not, or when it takes too long to answer.
        """
