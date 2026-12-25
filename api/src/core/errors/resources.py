from typing import Any

from pydantic import BaseModel, Field


class ErrorDetail(BaseModel):
    code: str = Field(description="What happened. It never changes, so decide by it.")
    message: str = Field(
        description="What happened, for the person to read, in the language of Accept-Language."
    )
    details: Any


class ErrorResource(BaseModel):
    """The body of every error the API returns."""

    error: ErrorDetail
