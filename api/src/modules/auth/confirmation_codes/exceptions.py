from src.core.errors.exceptions import BadRequestError
from src.core.i18n.texts import _


class WrongCodeError(BadRequestError):
    # Says the same in every case, and what to do about it is the same too.
    code = "wrong_or_expired_code"
    message = _("The code is wrong or no longer works. Check the numbers or ask for another.")
