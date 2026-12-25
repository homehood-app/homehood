import importlib
import pkgutil
from types import ModuleType


def autodiscover(package: str, submodule: str) -> list[ModuleType]:
    """Import every `<submodule>` inside a package, however deep it is.

    Alembic uses it to find the database models of every subject without a list to maintain.
    """

    def stop(_: str) -> None:
        # Without this, a package that cannot be imported is skipped, and its tables with it.
        raise

    root = importlib.import_module(package)
    names = [
        info.name
        for info in pkgutil.walk_packages(root.__path__, prefix=f"{package}.", onerror=stop)
        if info.name.endswith(f".{submodule}")
    ]
    return [importlib.import_module(name) for name in names]
