from email.message import EmailMessage

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from src.core.config import Settings
from src.core.errors.handlers import register_exception_handlers
from src.integrations.email.client import EmailClient
from src.integrations.email.dependencies import (
    EmailClientDep,
    create_email_provider,
    get_email_client,
)
from src.integrations.email.exceptions import (
    EmailDeliveryError,
    EmailDisabledError,
    EmailNotSentError,
)
from src.integrations.email.providers.base import EmailProvider
from src.integrations.email.providers.smtp import SmtpEmailProvider

RECIPIENT = "ana@example.com"


class FakeProvider(EmailProvider):
    """Keeps the messages it is given, or fails with an error."""

    def __init__(self, error: Exception | None = None) -> None:
        self.messages: list[EmailMessage] = []
        self.error = error

    async def deliver(self, message: EmailMessage) -> None:
        if self.error is not None:
            raise self.error
        self.messages.append(message)


def email_client(provider: EmailProvider | None) -> EmailClient:
    return EmailClient(provider=provider, sender="Homehood <homehood@example.com>")


async def send(client: EmailClient, *, to: str = RECIPIENT) -> None:
    await client.send(to=to, subject="Olá, Ana", text="The text body")


async def test_the_provider_receives_a_message_with_text_and_html() -> None:
    provider = FakeProvider()

    await email_client(provider).send(
        to=RECIPIENT, subject="Olá, Ana", text="Louça às 19h", html="<p>Louça às 19h</p>"
    )

    assert len(provider.messages) == 1
    message = provider.messages[0]
    assert message["From"] == "Homehood <homehood@example.com>"
    assert message["To"] == RECIPIENT
    assert message["Subject"] == "Olá, Ana"
    assert message["Date"]
    assert message["Message-ID"].endswith("@example.com>")
    text, html = message.get_body(("plain",)), message.get_body(("html",))
    assert text is not None
    assert text.get_content().strip() == "Louça às 19h"
    assert html is not None
    assert html.get_content().strip() == "<p>Louça às 19h</p>"


async def test_a_message_without_html_is_plain_text() -> None:
    provider = FakeProvider()

    await send(email_client(provider))

    assert provider.messages[0].get_content_type() == "text/plain"


async def test_a_delivery_error_is_an_application_error(caplog: pytest.LogCaptureFixture) -> None:
    with pytest.raises(EmailNotSentError):
        await send(email_client(FakeProvider(EmailDeliveryError("the service is down"))))

    assert "Could not send an email: the service is down" in caplog.text


async def test_the_log_does_not_show_the_text_of_an_unexpected_error(
    caplog: pytest.LogCaptureFixture,
) -> None:
    error = ValueError(f"{RECIPIENT} was refused")

    with pytest.raises(EmailNotSentError) as raised:
        await send(email_client(FakeProvider(error)))

    assert "Could not send an email: ValueError" in caplog.text
    assert RECIPIENT not in caplog.text
    assert RECIPIENT not in str(raised.value)


@pytest.mark.parametrize(
    "to", ["ana", "", "ana@example.com, eva@example.com", "ana@example.com\nBcc: eva@example.com"]
)
async def test_the_recipient_must_be_one_address(to: str) -> None:
    provider = FakeProvider()

    with pytest.raises(EmailNotSentError):
        await send(email_client(provider), to=to)

    assert provider.messages == []


async def test_sending_fails_when_the_installation_sends_no_email() -> None:
    with pytest.raises(EmailDisabledError, match="EMAIL_PROVIDER is not set"):
        await send(email_client(provider=None))


def test_the_settings_choose_the_provider() -> None:
    smtp = Settings(
        email_provider="smtp", smtp_host="mail.example.com", email_from="homehood@example.com"
    )

    assert isinstance(create_email_provider(smtp), SmtpEmailProvider)
    assert create_email_provider(Settings()) is None


async def test_a_route_receives_a_client_that_tests_can_replace() -> None:
    app = FastAPI()
    register_exception_handlers(app)

    @app.post("/send")
    async def send_email(client: EmailClientDep) -> None:
        await send(client)

    provider = FakeProvider(EmailDeliveryError("the service is down"))
    app.dependency_overrides[get_email_client] = lambda: email_client(provider)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as http:
        response = await http.post("/send")

    assert response.status_code == 503
    assert response.json()["error"]["code"] == "email_not_sent"
