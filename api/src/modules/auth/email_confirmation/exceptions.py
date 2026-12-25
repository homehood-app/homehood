from src.core.errors.exceptions import ConflictError
from src.core.i18n.texts import _


class EmailConfirmationOffError(ConflictError):
    code = "email_confirmation_off"
    message = _("This installation does not ask to confirm email addresses.")


class EmailAlreadyConfirmedError(ConflictError):
    code = "email_already_confirmed"
    message = _("The email address is already confirmed.")
