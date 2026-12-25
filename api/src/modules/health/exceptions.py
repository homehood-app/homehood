from src.core.errors.exceptions import ServiceUnavailableError
from src.core.i18n.texts import _


class DatabaseUnavailableError(ServiceUnavailableError):
    message = _("The database is not reachable.")
