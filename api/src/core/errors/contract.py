"""How the routes declare their errors in the contract."""

from typing import Any

from src.core.errors.resources import ErrorResource

# The errors that routes of every module have.
INVALID = {422: "Some fields are not valid."}
SIGNED_OUT = {401: "The access token is missing or expired, or the device was signed out."}
CLOSED = {403: "`pin_required`: the account has a PIN on this device, and it is closed."}
# Every route that asks for the account in use.
ACCOUNT_IN_USE = SIGNED_OUT | CLOSED
TOO_MANY = {429: "Too many attempts. The Retry-After header says how many seconds to wait."}
EMAIL_NOT_SENT = {503: "The email could not be sent. Nothing changed."}


def errors(descriptions: dict[int, str]) -> dict[int | str, dict[str, Any]]:
    """Declare the errors of a route: `errors(ACCOUNT_IN_USE | {404: "No such task."})`."""
    responses: dict[int | str, dict[str, Any]] = {
        code: {"model": ErrorResource, "description": description}
        for code, description in descriptions.items()
    }
    if 429 in responses:
        responses[429]["headers"] = {
            "Retry-After": {"description": "In seconds.", "schema": {"type": "integer"}}
        }
    return responses
