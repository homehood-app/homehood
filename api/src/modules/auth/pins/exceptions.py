from src.core.errors.exceptions import BadRequestError, ConflictError, ForbiddenError
from src.core.i18n.texts import _


class PinRequiredError(ForbiddenError):
    # Not a 401: the device is still signed in, and must not sign out because of it.
    code = "pin_required"
    message = _("Type the PIN to open this account.")


class WrongPinError(BadRequestError):
    code = "wrong_pin"
    message = _("The PIN is wrong. Try again.")


class PinBlockedError(BadRequestError):
    code = "pin_blocked"
    message = _("The PIN was wrong too many times. Use the password of the account.")


class WrongPasswordError(BadRequestError):
    # In place of a PIN. Signing in has its own, which does not say which of the two is wrong.
    code = "wrong_password"
    message = _("The password is wrong. Check it and try again.")


class PinAlreadyOnError(ConflictError):
    code = "pin_already_on"
    message = _("This account already has a PIN on this device.")


class NoPinError(ConflictError):
    code = "no_pin"
    message = _("This account has no PIN on this device.")


# What a route that takes the PIN or the password can answer.
WRONG_PROOF = (WrongPinError, PinBlockedError, WrongPasswordError)
