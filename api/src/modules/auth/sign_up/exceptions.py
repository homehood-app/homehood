from src.core.errors.exceptions import NotFoundError
from src.core.i18n.texts import _


class SignUpNotFoundError(NotFoundError):
    code = "sign_up_not_found"
    message = _("This sign-up no longer works. Start again to get another code.")
