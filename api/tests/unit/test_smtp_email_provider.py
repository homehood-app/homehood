import asyncio
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from email import message_from_bytes, policy
from email.message import EmailMessage
from typing import Any

import pytest
from aiosmtpd.smtp import SMTP, AuthResult, Envelope, LoginPassword, Session

from src.core.config import Settings
from src.integrations.email.providers.base import EmailDeliveryError
from src.integrations.email.providers.smtp import SmtpEmailProvider

USERNAME = "homehood"
PASSWORD = "s3cret"
RECIPIENT = "ana@example.com"


class Inbox:
    """What the SMTP server in these tests does with a message: it keeps it."""

    def __init__(self) -> None:
        self.envelopes: list[Envelope] = []
        self.refuse_recipients = False

    async def handle_RCPT(  # noqa: N802, the name aiosmtpd looks for
        self, server: SMTP, session: Session, envelope: Envelope, address: str, options: list[str]
    ) -> str:
        if self.refuse_recipients:
            return f"550 5.1.1 <{address}> does not exist"
        envelope.rcpt_tos.append(address)
        return "250 OK"

    async def handle_DATA(  # noqa: N802
        self, server: SMTP, session: Session, envelope: Envelope
    ) -> str:
        self.envelopes.append(envelope)
        return "250 OK"

    @property
    def messages(self) -> list[EmailMessage]:
        return [
            message_from_bytes(envelope.original_content or b"", policy=policy.default)
            for envelope in self.envelopes
        ]


@asynccontextmanager
async def smtp_server(inbox: Inbox, **options: Any) -> AsyncGenerator[int]:
    """Run an SMTP server for the length of a test, and give its port."""
    loop = asyncio.get_running_loop()
    server = await loop.create_server(
        lambda: SMTP(inbox, loop=loop, hostname="localhost", **options), "127.0.0.1", 0
    )
    async with server:
        yield server.sockets[0].getsockname()[1]


def check_credentials(
    server: SMTP, session: Session, envelope: Envelope, mechanism: str, data: Any
) -> AuthResult:
    accepted = data == LoginPassword(USERNAME.encode(), PASSWORD.encode())
    return AuthResult(success=accepted, handled=False)


def smtp_provider(port: int, **overrides: Any) -> SmtpEmailProvider:
    values: dict[str, Any] = {
        "smtp_host": "127.0.0.1",
        "smtp_port": port,
        "smtp_security": "none",
        "smtp_timeout_seconds": 5,
        **overrides,
    }
    return SmtpEmailProvider(Settings(**values))


def message() -> EmailMessage:
    message = EmailMessage()
    message["From"] = "Homehood <homehood@example.com>"
    message["To"] = RECIPIENT
    message["Subject"] = "Olá, Ana"
    message.set_content("Louça às 19h")
    return message


async def test_a_message_reaches_the_server() -> None:
    inbox = Inbox()
    async with smtp_server(inbox) as port:
        await smtp_provider(port).deliver(message())

    assert [envelope.rcpt_tos for envelope in inbox.envelopes] == [[RECIPIENT]]
    assert inbox.envelopes[0].mail_from == "homehood@example.com"
    received = inbox.messages[0]
    assert received["From"] == "Homehood <homehood@example.com>"
    assert received["Subject"] == "Olá, Ana"
    assert received.get_content().strip() == "Louça às 19h"


@pytest.mark.filterwarnings("ignore:Requiring AUTH while not requiring TLS")
async def test_the_provider_signs_in_to_the_server() -> None:
    inbox = Inbox()
    async with smtp_server(
        inbox, authenticator=check_credentials, auth_required=True, auth_require_tls=False
    ) as port:
        provider = smtp_provider(port, smtp_username=USERNAME, smtp_password=PASSWORD)
        await provider.deliver(message())

    assert len(inbox.envelopes) == 1


@pytest.mark.filterwarnings("ignore:Requiring AUTH while not requiring TLS")
async def test_wrong_credentials_are_a_delivery_error() -> None:
    inbox = Inbox()
    async with smtp_server(
        inbox, authenticator=check_credentials, auth_required=True, auth_require_tls=False
    ) as port:
        provider = smtp_provider(port, smtp_username=USERNAME, smtp_password="wr0ng")
        with pytest.raises(EmailDeliveryError) as raised:
            await provider.deliver(message())

    assert inbox.envelopes == []
    assert str(raised.value) == f"127.0.0.1:{port}: SMTPAuthenticationError (535)"


async def test_a_refused_recipient_is_a_delivery_error_that_does_not_name_them() -> None:
    inbox = Inbox()
    inbox.refuse_recipients = True
    async with smtp_server(inbox) as port:
        with pytest.raises(EmailDeliveryError) as raised:
            await smtp_provider(port).deliver(message())

    assert str(raised.value) == f"127.0.0.1:{port}: SMTPRecipientsRefused (550)"


async def test_an_unreachable_server_is_a_delivery_error() -> None:
    with pytest.raises(EmailDeliveryError, match=r"127\.0\.0\.1:1: SMTPConnectError"):
        await smtp_provider(port=1).deliver(message())


async def test_a_server_that_does_not_answer_is_a_delivery_error() -> None:
    async def say_nothing(reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        await reader.read()
        writer.close()

    server = await asyncio.start_server(say_nothing, "127.0.0.1", 0)
    async with server:
        port = server.sockets[0].getsockname()[1]
        async with asyncio.timeout(3):
            with pytest.raises(EmailDeliveryError):
                await smtp_provider(port, smtp_timeout_seconds=0.1).deliver(message())


@pytest.mark.parametrize("security", ["starttls", "tls"])
async def test_a_message_is_never_sent_without_the_encryption_asked_for(security: str) -> None:
    inbox = Inbox()
    async with smtp_server(inbox) as port:
        with pytest.raises(EmailDeliveryError):
            await smtp_provider(port, smtp_security=security).deliver(message())

    assert inbox.envelopes == []
