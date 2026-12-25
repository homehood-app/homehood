from src.core.errors.exceptions import BadRequestError, NotFoundError, UnauthorizedError
from src.core.i18n.texts import _


class WrongCredentialsError(UnauthorizedError):
    code = "wrong_credentials"
    message = _("The email or the password is wrong. Check both and try again.")


class WrongPasswordError(BadRequestError):
    # For an account the device already has. Signing in says WrongCredentialsError.
    code = "wrong_password"
    message = _("The password is wrong. Check it and try again.")


class SessionEndedError(UnauthorizedError):
    code = "session_ended"
    message = _("This device is signed out of the account. Sign in again.")


class DeviceNotFoundError(NotFoundError):
    code = "device_not_found"
    message = _("This device is not signed in to the account.")
