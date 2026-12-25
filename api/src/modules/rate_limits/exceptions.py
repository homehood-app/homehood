import math
from datetime import timedelta
from typing import ClassVar

from fastapi import status

from src.core.errors.exceptions import AppError
from src.core.i18n.texts import Text, ngettext


class TooManyAttemptsError(AppError):
    status_code = status.HTTP_429_TOO_MANY_REQUESTS
    code = "too_many_attempts"
    description = "Too many attempts. The Retry-After header says how many seconds to wait."
    described_headers: ClassVar = {
        "Retry-After": {"description": "In seconds.", "schema": {"type": "integer"}}
    }

    def __init__(self, wait: timedelta) -> None:
        super().__init__()
        seconds = max(1, math.ceil(wait.total_seconds()))
        self.headers["Retry-After"] = str(seconds)
        self.message = _describe_wait(seconds)


def _describe_wait(seconds: int) -> Text:
    """Round up, so nobody comes back too early."""
    if seconds < 60:
        return ngettext(
            "That was too many attempts. Try again in {count} second.",
            "That was too many attempts. Try again in {count} seconds.",
            seconds,
        )
    return ngettext(
        "That was too many attempts. Try again in {count} minute.",
        "That was too many attempts. Try again in {count} minutes.",
        math.ceil(seconds / 60),
    )
