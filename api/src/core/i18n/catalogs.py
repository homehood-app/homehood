"""The translations, read from `src/locales/`: one gettext catalog for each module."""

from functools import lru_cache
from gettext import GNUTranslations, NullTranslations
from io import BytesIO
from pathlib import Path
from typing import get_args

from babel.messages.mofile import write_mo
from babel.messages.pofile import read_po

from src.core.i18n.language import DEFAULT_LANGUAGE, Language

LOCALES = Path(__file__).parents[2] / "locales"


@lru_cache
def catalog_of(language: Language) -> NullTranslations:
    if language == DEFAULT_LANGUAGE:
        # Its texts are the ones in the code.
        return NullTranslations()
    paths = sorted((LOCALES / language).glob("*.po"))
    if not paths:
        raise FileNotFoundError(f"There are no translations in {LOCALES / language}")
    catalog = NullTranslations()
    for path in paths:
        # Compiled here, in memory, so there is no compiled file to keep up to date.
        compiled = BytesIO()
        with path.open("rb") as file:
            write_mo(compiled, read_po(file, locale=language))
        compiled.seek(0)
        # A text that is not in this one is looked for in the ones before.
        module = GNUTranslations(compiled)
        module.add_fallback(catalog)
        catalog = module
    return catalog


def load_catalogs() -> None:
    """Read every catalog, so that a broken one stops the API from starting."""
    for language in get_args(Language):
        catalog_of(language)
