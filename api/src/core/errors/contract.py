"""How the routes declare their errors in the contract."""

from collections import defaultdict
from typing import Any

from src.core.errors.exceptions import AppError
from src.core.errors.resources import ErrorResource
from src.core.i18n.language import DEFAULT_LANGUAGE


def errors(*exceptions: type[AppError]) -> dict[int | str, dict[str, Any]]:
    """Declare what a route can raise: `errors(TaskNotFoundError, InvalidRequestError)`.

    The status, the code and the text come from each class. The ones with the same status are
    listed together, each with its code.
    """
    by_status: dict[int, list[type[AppError]]] = defaultdict(list)
    for exception in exceptions:
        by_status[exception.status_code].append(exception)
    return {status: _describe(group) for status, group in sorted(by_status.items())}


def _describe(exceptions: list[type[AppError]]) -> dict[str, Any]:
    lines = [
        f"`{exception.code}`: {exception.description or exception.message.to(DEFAULT_LANGUAGE)}"
        for exception in exceptions
    ]
    response: dict[str, Any] = {
        "model": ErrorResource,
        "description": lines[0] if len(lines) == 1 else "\n".join(f"- {line}" for line in lines),
    }
    headers = {
        name: header
        for exception in exceptions
        for name, header in exception.described_headers.items()
    }
    if headers:
        response["headers"] = headers
    return response
