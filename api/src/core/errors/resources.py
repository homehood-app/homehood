from typing import Any

from pydantic import BaseModel


class ErrorDetail(BaseModel):
    code: str
    message: str
    details: Any


class ErrorResource(BaseModel):
    """The body of every error the API returns."""

    error: ErrorDetail
