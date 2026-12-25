"""The answers to what goes wrong, in our format and in the language of the person."""

from collections.abc import Mapping
from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from src.core.errors.exceptions import (
    AppError,
    BadRequestError,
    MethodNotAllowedError,
    NotFoundError,
)
from src.core.errors.resources import ErrorDetail, ErrorResource
from src.core.i18n.language import get_language
from src.core.i18n.texts import Text, _, ngettext
from src.core.logging import get_logger

logger = get_logger(__name__)

INVALID_REQUEST = _("Some fields are not valid.")


def _describe_invalid(kind: str, context: Mapping[str, Any]) -> Text:
    """Say what is wrong with a field, from the type of the error in Pydantic.

    Pydantic's own texts are in English, and some repeat what was sent.
    """
    match kind:
        case "missing":
            return _("This field is required.")
        case "string_type" | "string_unicode":
            return _("This has to be a text.")
        case "string_too_short" | "too_short":
            return ngettext(
                "Use at least {count} character.",
                "Use at least {count} characters.",
                context["min_length"],
            )
        case "string_too_long" | "too_long":
            return ngettext(
                "Use at most {count} character.",
                "Use at most {count} characters.",
                context["max_length"],
            )
        case "uuid_parsing" | "uuid_type":
            return _("This is not a valid id.")
        case "json_invalid" | "model_attributes_type":
            return _("The body has to be a valid JSON object.")
        case _:
            return _("This value is not valid.")


def _respond(
    request: Request,
    *,
    status_code: int,
    code: str,
    message: Text,
    details: Any = None,
    headers: Mapping[str, str] | None = None,
) -> JSONResponse:
    language = get_language(request)
    error = ErrorDetail(code=code, message=message.to(language), details=details)
    return JSONResponse(
        status_code=status_code,
        content=ErrorResource(error=error).model_dump(mode="json"),
        headers={**(headers or {}), "Content-Language": language, "Vary": "Accept-Language"},
    )


async def _app_error_handler(request: Request, exc: Exception) -> JSONResponse:
    assert isinstance(exc, AppError)
    return _respond(
        request,
        status_code=exc.status_code,
        code=exc.code,
        message=exc.message,
        details=exc.details,
        headers=exc.headers,
    )


async def _validation_error_handler(request: Request, exc: Exception) -> JSONResponse:
    """Say which fields are wrong, without repeating what was sent: it may be a password."""
    assert isinstance(exc, RequestValidationError)
    language = get_language(request)
    details = [
        {
            "field": ".".join(str(part) for part in error["loc"][1:]),
            "code": error["type"],
            "message": _describe_invalid(error["type"], error.get("ctx", {})).to(language),
        }
        for error in exc.errors()
    ]
    return _respond(
        request,
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        code="invalid_request",
        message=INVALID_REQUEST,
        details=details,
    )


async def _framework_error_handler(request: Request, exc: Exception) -> JSONResponse:
    """Give our format to what the framework refuses, such as an address that does not exist."""
    assert isinstance(exc, HTTPException)
    known: dict[int, type[AppError]] = {
        status.HTTP_404_NOT_FOUND: NotFoundError,
        status.HTTP_405_METHOD_NOT_ALLOWED: MethodNotAllowedError,
    }
    is_ours = exc.status_code >= status.HTTP_500_INTERNAL_SERVER_ERROR
    error = known.get(exc.status_code, AppError if is_ours else BadRequestError)
    return _respond(
        request,
        status_code=exc.status_code,
        code=error.code,
        message=error.message,
        headers=exc.headers,
    )


async def _unhandled_error_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error", exc_info=exc)
    return _respond(
        request,
        status_code=AppError.status_code,
        code=AppError.code,
        message=AppError.message,
    )


def register_exception_handlers(app: FastAPI) -> None:
    app.add_exception_handler(AppError, _app_error_handler)
    app.add_exception_handler(RequestValidationError, _validation_error_handler)
    app.add_exception_handler(HTTPException, _framework_error_handler)
    app.add_exception_handler(Exception, _unhandled_error_handler)
