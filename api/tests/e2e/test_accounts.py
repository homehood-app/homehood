from httpx import AsyncClient

from tests.e2e.helpers import EMAIL, get_account, sign_up


async def test_the_account_in_use_is_shown_to_its_holder(client: AsyncClient) -> None:
    signed_in = (await sign_up(client)).json()

    response = await get_account(client, signed_in)

    assert response.status_code == 200
    assert response.json() == {
        "id": signed_in["account"]["id"],
        "name": "Ana",
        "email": EMAIL,
        "needs_email_confirmation": False,
    }
