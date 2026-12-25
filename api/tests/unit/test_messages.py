from pathlib import Path

import pytest

from scripts.messages import collect, find_problems, update

HELLO = '_("Hello, {name}.", name="Ana")\n'
TASKS = 'ngettext("{count} task", "{count} tasks", 2)\n'
TRANSLATIONS = {
    'msgid "Hello, {name}."\nmsgstr ""': 'msgid "Hello, {name}."\nmsgstr "Oi, {name}."',
    'msgstr[0] ""': 'msgstr[0] "{count} tarefa"',
    'msgstr[1] ""': 'msgstr[1] "{count} tarefas"',
}


@pytest.fixture
def code(tmp_path: Path) -> Path:
    """An application with a text in `people` and another in a subject of `tasks`."""
    write(tmp_path / "modules" / "people" / "exceptions.py", HELLO)
    write(tmp_path / "modules" / "tasks" / "lists" / "emails.py", TASKS)
    return tmp_path


def write(file: Path, content: str) -> None:
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(content)


def translated(files: dict[str, bytes]) -> dict[str, bytes]:
    result = {}
    for module, content in files.items():
        text = content.decode()
        for source, translation in TRANSLATIONS.items():
            text = text.replace(source, translation)
        result[module] = text.encode()
    return result


def test_each_module_has_a_file_which_waits_for_its_translations(code: Path) -> None:
    files = update(collect(code), "pt", {})

    assert find_problems(files) == [
        "people.po: not translated: 'Hello, {name}.'",
        "tasks.po: not translated: '{count} task'",
    ]


def test_what_is_outside_the_modules_has_files_too(tmp_path: Path) -> None:
    write(tmp_path / "main.py", '_("From main")')
    write(tmp_path / "core" / "exceptions.py", '_("From core")')
    write(tmp_path / "integrations" / "email" / "client.py", '_("From email")')

    modules = collect(tmp_path)

    assert set(modules) == {"core", "integrations"}
    assert "From main" in modules["core"]
    assert "From core" in modules["core"]


def test_translated_files_are_ready_and_do_not_change_by_themselves(code: Path) -> None:
    files = translated(update(collect(code), "pt", {}))

    assert find_problems(files) == []
    assert update(collect(code), "pt", files) == files


def test_a_text_that_changed_needs_its_translation_seen_again(code: Path) -> None:
    files = translated(update(collect(code), "pt", {}))
    write(code / "modules" / "people" / "exceptions.py", HELLO.replace("Hello,", "Hello"))

    updated = update(collect(code), "pt", files)

    assert updated["people"] != files["people"]
    assert updated["tasks"] == files["tasks"]
    assert find_problems(updated) == ["people.po: marked as fuzzy: 'Hello {name}.'"]


# One name comes before `people` and the other after it, which is the order of the files.
@pytest.mark.parametrize("module", ["households", "relatives"])
def test_code_that_moves_to_another_module_brings_its_translations(code: Path, module: str) -> None:
    files = translated(update(collect(code), "pt", {}))
    old = code / "modules" / "people" / "exceptions.py"
    write(code / "modules" / module / "exceptions.py", old.read_text())
    old.unlink()

    updated = update(collect(code), "pt", files)

    assert set(updated) == {module, "tasks"}
    assert updated[module] == files["people"]


@pytest.mark.parametrize("wrong", ["{nome}", "{name", "ela"])
def test_a_translation_has_the_placeholders_of_the_text(code: Path, wrong: str) -> None:
    files = translated(update(collect(code), "pt", {}))
    files["people"] = files["people"].replace(b"Oi, {name}", f"Oi, {wrong}".encode())

    assert find_problems(files) == ["people.po: with other placeholders: 'Hello, {name}.'"]


def test_a_text_of_two_modules_has_one_translation(code: Path) -> None:
    write(code / "modules" / "tasks" / "exceptions.py", HELLO)
    files = translated(update(collect(code), "pt", {}))
    assert find_problems(files) == []

    files["tasks"] = files["tasks"].replace(b"Oi,", "Olá,".encode())

    assert find_problems(files) == [
        "tasks.po: translated in another way in people.po: 'Hello, {name}.'"
    ]
