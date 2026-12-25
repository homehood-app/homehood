"""core/ is what everything relies on, so it can rely on nothing outside it."""

import ast
from pathlib import Path

import pytest

import src.core
import src.integrations

CORE = Path(src.core.__path__[0])
INTEGRATIONS = Path(src.integrations.__path__[0])


def find_imports(package: Path, *forbidden: str) -> list[str]:
    """Find the imports of the forbidden packages, wherever they are in the code of a package."""
    found = []
    for file in package.rglob("*.py"):
        for node in ast.walk(ast.parse(file.read_text())):
            match node:
                case ast.Import():
                    names = [alias.name for alias in node.names]
                case ast.ImportFrom():
                    # With the names, because of `from src import modules`.
                    names = [f"{node.module}.{alias.name}" for alias in node.names]
                case _:
                    continue
            found += [
                f"{file.relative_to(package.parent)}: {name}"
                for name in names
                if f"{name}.".startswith(tuple(f"{other}." for other in forbidden))
            ]
    return found


@pytest.mark.parametrize(
    ("package", "forbidden"),
    [(CORE, ("src.modules", "src.integrations")), (INTEGRATIONS, ("src.modules",))],
)
def test_a_layer_never_imports_the_ones_above(package: Path, forbidden: tuple[str, ...]) -> None:
    assert find_imports(package, *forbidden) == []


def test_the_search_finds_every_way_to_import(tmp_path: Path) -> None:
    (tmp_path / "file.py").write_text(
        "import src.modules.accounts\n"
        "from src import modules\n"
        "from src.modules import accounts\n"
        "def later():\n"
        "    from src.modules.accounts.entities import Account\n"
        "import src.modules_of_another_name\n"
    )

    assert len(find_imports(tmp_path, "src.modules")) == 4
