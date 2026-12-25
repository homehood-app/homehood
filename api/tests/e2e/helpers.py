"""What the tests that need an account share."""

import re
from email.message import EmailMessage
from typing import Any

from httpx import AsyncClient, Response

from src.integrations.email.exceptions import EmailDeliveryError
from src.integrations.email.providers.base import EmailProvider

EMAIL = "ana@example.com"
PASSWORD = "correct horse"
PIN = "2580"
WRONG_PIN = "0852"


class Inbox(EmailProvider):
    """Keeps every email the API sends, or refuses them all."""

    def __init__(self) -> None:
        self.messages: list[EmailMessage] = []
        self.is_down = False

    async def deliver(self, message: EmailMessage) -> None:
        if self.is_down:
            raise EmailDeliveryError("the service is down")
        self.messages.append(message)

    def last_code(self, to: str = EMAIL) -> str:
        """Read the code in the last message sent to an address."""
        message = next(m for m in reversed(self.messages) if m["To"] == to)
        match = re.search(r"\b\d{6}\b", message.get_content())
        assert match is not None
        return match[0]


def wrong(code: str) -> str:
    """A code that is not this one."""
    return f"{(int(code) + 1) % 1_000_000:06}"


def error_code(response: Response) -> str:
    return response.json()["error"]["code"]


def bearer(signed_in: dict[str, Any]) -> dict[str, str]:
    return {"Authorization": f"Bearer {signed_in['access_token']}"}


async def sign_up(client: AsyncClient, **changes: Any) -> Response:
    data = {"name": "Ana", "email": EMAIL, "password": PASSWORD, **changes}
    return await client.post("/sign-up", json=data)


async def confirm(client: AsyncClient, sign_up_id: str, code: str) -> Response:
    return await client.post("/sign-up/confirm", json={"sign_up_id": sign_up_id, "code": code})


async def ask_for_new_code(client: AsyncClient, sign_up_id: str, **changes: Any) -> Response:
    return await client.post("/sign-up/code", json={"sign_up_id": sign_up_id, **changes})


async def sign_in(client: AsyncClient, **changes: Any) -> Response:
    return await client.post("/sessions", json={"email": EMAIL, "password": PASSWORD, **changes})


async def refresh(client: AsyncClient, signed_in: dict[str, Any], **data: Any) -> Response:
    return await client.post(f"/sessions/{signed_in['session_id']}/refresh", json=data or None)


async def get_account(client: AsyncClient, signed_in: dict[str, Any]) -> Response:
    return await client.get("/account", headers=bearer(signed_in))


async def turn_on_pin(client: AsyncClient, signed_in: dict[str, Any], pin: str = PIN) -> Response:
    return await client.post("/sessions/current/pin", headers=bearer(signed_in), json={"pin": pin})


async def sign_up_with_pin(client: AsyncClient, **changes: Any) -> dict[str, Any]:
    """Sign up and turn a PIN on. Gives what the device has afterwards, with the account open."""
    response = await turn_on_pin(client, (await sign_up(client, **changes)).json())
    assert response.status_code == 201
    return response.json()


async def open_account(client: AsyncClient, signed_in: dict[str, Any], **proof: str) -> Response:
    return await client.post(f"/sessions/{signed_in['session_id']}/open", json=proof)


async def close_account(client: AsyncClient, signed_in: dict[str, Any]) -> Response:
    return await client.post(f"/sessions/{signed_in['session_id']}/close")
