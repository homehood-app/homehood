from typing import Any

from fastapi import status

from src.core.i18n.texts import Text, _


class AppError(Exception):
    """Base class for expected, client-facing errors raised anywhere in the app."""

    status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR
    code: str = "internal_error"
    message: Text = _("Something went wrong on our side. Try again in a little while.")

    def __init__(self, *, details: Any = None) -> None:
        self.details = details
        self.headers: dict[str, str] = {}
        super().__init__(self.code)


class BadRequestError(AppError):
    status_code = status.HTTP_400_BAD_REQUEST
    code = "bad_request"
    message = _("The request is invalid.")


class UnauthorizedError(AppError):
    status_code = status.HTTP_401_UNAUTHORIZED
    code = "unauthorized"
    message = _("Authentication is required.")


class ForbiddenError(AppError):
    status_code = status.HTTP_403_FORBIDDEN
    code = "forbidden"
    message = _("You do not have permission to perform this action.")


class NotFoundError(AppError):
    status_code = status.HTTP_404_NOT_FOUND
    code = "not_found"
    message = _("Resource not found.")


class MethodNotAllowedError(AppError):
    status_code = status.HTTP_405_METHOD_NOT_ALLOWED
    code = "method_not_allowed"
    message = _("This address does not accept this method.")


class ConflictError(AppError):
    status_code = status.HTTP_409_CONFLICT
    code = "conflict"
    message = _("The resource conflicts with the current state.")


class ServiceUnavailableError(AppError):
    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    code = "service_unavailable"
    message = _("The service is temporarily unavailable.")
