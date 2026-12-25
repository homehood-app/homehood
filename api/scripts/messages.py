"""Keep the translations in src/locales/ in step with the texts in the code.

Run it from api/ after changing a text: uv run python -m scripts.messages
Each module has its own file. New texts arrive without a translation, unless another module has
one, and a text that changed keeps the old translation marked as fuzzy: correct it and take the
mark away. With --check it changes nothing, and fails when a file is out of date or incomplete.
CI runs that.
"""

import sys
from collections import defaultdict
from io import BytesIO
from pathlib import Path
from string import Formatter
from typing import get_args

from babel.messages.catalog import Catalog, Message
from babel.messages.extract import extract_from_dir
from babel.messages.pofile import read_po, write_po

from src.core.i18n.catalogs import LOCALES
from src.core.i18n.language import DEFAULT_LANGUAGE, Language

SOURCE = Path(__file__).resolve().parent.parent / "src"
KEYWORDS = {"_": None, "ngettext": (1, 2)}
# Where Babel's are not what we want: it has a third form in Portuguese, only for millions.
PLURAL_FORMS = {"pt": "nplurals=2; plural=(n > 1);"}
# Ours, because Babel's has the date, its own version and who translated.
HEADER = """\
# The texts of one module. After changing one in the code, run `make messages`.
msgid ""
msgstr ""
"Language: {language}\\n"
"Plural-Forms: {plural_forms}\\n"
"MIME-Version: 1.0\\n"
"Content-Type: text/plain; charset=utf-8\\n"
"Content-Transfer-Encoding: 8bit\\n"

"""


def collect(source: Path = SOURCE) -> dict[str, Catalog]:
    """Find every text marked in the code, by module."""
    modules: dict[str, Catalog] = defaultdict(Catalog)
    for file, _line, message, _comments, context in extract_from_dir(
        source, method_map=[("**.py", "python")], keywords=KEYWORDS
    ):
        modules[_module_of(Path(file))].add(message, context=context)
    return dict(modules)


def _module_of(file: Path) -> str:
    match file.parts:
        case ("modules", module, _, *_):
            return module
        case ("integrations", *_):
            return "integrations"
        case _:
            return "core"


def update(
    modules: dict[str, Catalog], language: str, current: dict[str, bytes]
) -> dict[str, bytes]:
    """Bring the files of a language up to date with the texts, and leave out what has none."""
    before = {module: read_po(BytesIO(content)) for module, content in current.items()}
    updated = {}
    for module, texts in sorted(modules.items()):
        plural_forms = PLURAL_FORMS.get(language) or Catalog(locale=language).plural_forms
        header = HEADER.format(language=language, plural_forms=plural_forms).encode()
        # Read again, because updating it takes away texts that another module may be receiving.
        catalog = read_po(BytesIO(current.get(module, header)))
        for text in texts:
            if text.id and text.id not in catalog:
                # Code that moves to another module brings its translations.
                others = [other[text.id] for other in before.values() if text.id in other]
                translated = next((message for message in others if all(_forms(message)[1])), None)
                if translated is not None:
                    catalog[text.id] = translated
        catalog.update(texts)
        file = BytesIO()
        # In a stable order and without line numbers, so it changes only when a text does.
        write_po(
            file,
            catalog,
            omit_header=True,
            no_location=True,
            sort_output=True,
            ignore_obsolete=True,
        )
        updated[module] = header + file.getvalue().strip() + b"\n"
    return updated


def find_problems(files: dict[str, bytes]) -> list[str]:
    """Say which texts of a language are not ready for people to read."""
    problems = []
    translated: dict[str, tuple[str, list[str]]] = {}
    for module, content in files.items():
        for message in read_po(BytesIO(content)):
            if not message.id:
                continue
            sources, translations = _forms(message)
            text = sources[0]
            if not all(translations):
                problems.append(f"{module}.po: not translated: {text!r}")
                continue
            # Only one of them would be shown, in both places.
            other, same = translated.setdefault(text, (module, translations))
            if message.fuzzy:
                problems.append(f"{module}.po: marked as fuzzy: {text!r}")
            elif any(
                _placeholders(translation) != _placeholders(sources[min(form, len(sources) - 1)])
                for form, translation in enumerate(translations)
            ):
                problems.append(f"{module}.po: with other placeholders: {text!r}")
            elif translations != same:
                problems.append(f"{module}.po: translated in another way in {other}.po: {text!r}")
    return problems


def _forms(message: Message) -> tuple[list[str], list[str]]:
    """The singular and the plurals of a message, in English and in its translation."""
    sources = [message.id] if isinstance(message.id, str) else list(message.id)
    translated = message.string
    return sources, [translated or ""] if not isinstance(translated, (list, tuple)) else [
        *translated
    ]


def _placeholders(text: str) -> set[str] | None:
    try:
        return {name for _, name, _, _ in Formatter().parse(text) if name is not None}
    except ValueError:
        # A bracket is missing.
        return None


def main() -> None:
    is_check = "--check" in sys.argv[1:]
    modules = collect()
    failed = False
    for language in get_args(Language):
        if language == DEFAULT_LANGUAGE:
            continue
        folder = LOCALES / language
        current = {path.stem: path.read_bytes() for path in folder.glob("*.po")}
        updated = update(modules, language, current)
        for module in sorted(current.keys() | updated.keys()):
            if updated.get(module) == current.get(module):
                continue
            path = folder / f"{module}.po"
            name = path.relative_to(SOURCE.parent)
            if is_check:
                failed = True
                print(f"{name} is out of date. Run `make messages` and commit the result.")
            elif module in updated:
                folder.mkdir(parents=True, exist_ok=True)
                path.write_bytes(updated[module])
                print(f"Updated {name}")
            else:
                path.unlink()
                print(f"Removed {name}, which has no texts left")
        for problem in find_problems(updated):
            failed = True
            print(f"{language}/{problem}")
    if failed and is_check:
        sys.exit(1)


if __name__ == "__main__":
    main()
