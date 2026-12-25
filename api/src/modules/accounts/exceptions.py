from src.core.errors.exceptions import ConflictError
from src.core.i18n.texts import _


class EmailInUseError(ConflictError):
    code = "email_in_use"
    message = _("This email already has an account.")
