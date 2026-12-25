from pathlib import Path

import pytest
from sqlmodel import SQLModel, text
from sqlmodel.ext.asyncio.session import AsyncSession

import src.modules
from src.core.database.discovery import autodiscover

MODULES = Path(src.modules.__file__).parent


def test_the_entities_of_every_subject_are_found() -> None:
    files = {Path(str(module.__file__)) for module in autodiscover("src.modules", "entities")}

    assert files == set(MODULES.rglob("entities.py"))
    # At least one of them is inside a module, and not at its top.
    assert MODULES / "auth" / "sessions" / "entities.py" in files


async def test_every_table_of_the_database_has_an_entity(session: AsyncSession) -> None:
    autodiscover("src.modules", "entities")
    connection = await session.connection()
    rows = await connection.execute(
        text("select tablename from pg_tables where schemaname = 'public'")
    )

    assert {name for (name,) in rows} == {*SQLModel.metadata.tables, "alembic_version"}


def test_a_package_that_cannot_be_imported_is_not_skipped(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    broken = tmp_path / "some_modules" / "broken"
    broken.mkdir(parents=True)
    (tmp_path / "some_modules" / "__init__.py").touch()
    (broken / "__init__.py").write_text("import a_package_that_does_not_exist")
    monkeypatch.syspath_prepend(tmp_path)

    with pytest.raises(ModuleNotFoundError):
        autodiscover("some_modules", "entities")
