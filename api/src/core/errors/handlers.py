"""The answers to what goes wrong, in our format and in the language of the person."""

from typing import Any

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from src.core.errors.exceptions import (
    AppError,
)
from src.core.errors.resources import ErrorDetail, ErrorResource
from src.core.i18n.language import get_language
from src.core.i18n.texts import Text
from src.core.logging import get_logger

logger = get_logger(__name__)


def _respond(
    request: Request,
    *,
    status_code: int,
    code: str,
    message: Text,
    details: Any = None,
) -> JSONResponse:
    language = get_language(request)
    error = ErrorDetail(code=code, message=message.to(language), details=details)
    return JSONResponse(
        status_code=status_code,
        content=ErrorResource(error=error).model_dump(mode="json"),
        headers={"Content-Language": language, "Vary": "Accept-Language"},
    )


async def _app_error_handler(request: Request, exc: Exception) -> JSONResponse:
    assert isinstance(exc, AppError)
    return _respond(
        request,
        status_code=exc.status_code,
        code=exc.code,
        message=exc.message,
        details=exc.details,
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
    app.add_exception_handler(Exception, _unhandled_error_handler)
