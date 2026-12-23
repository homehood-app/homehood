import importlib
import importlib.util
import pkgutil
from types import ModuleType


def autodiscover(package: str, submodule: str) -> list[ModuleType]:
    """Import `<package>.<child>.<submodule>` for every child package that has one.

    Alembic uses it to find the database models of every module without a list to maintain.
    """
    root = importlib.import_module(package)
    imported: list[ModuleType] = []
    for info in pkgutil.iter_modules(root.__path__):
        if not info.ispkg:
            continue
        name = f"{package}.{info.name}.{submodule}"
        if importlib.util.find_spec(name) is not None:
            imported.append(importlib.import_module(name))
    return imported
