from collections.abc import Iterator

import pytest

import src.main  # noqa: F401  Loads every exception.
from src.core.errors.exceptions import AppError
from src.core.i18n.texts import _, ngettext


def subclasses(error: type[AppError]) -> Iterator[type[AppError]]:
    for subclass in error.__subclasses__():
        yield subclass
        yield from subclasses(subclass)


ERRORS = sorted({AppError, *subclasses(AppError)}, key=lambda error: error.__qualname__)


@pytest.mark.parametrize("error", ERRORS)
def test_every_error_has_its_own_message_in_every_language(error: type[AppError]) -> None:
    # Not the one of the class it comes from, which would say something else.
    message = vars(error)["message"]

    english, portuguese = message.to("en"), message.to("pt")
    assert english
    assert portuguese
    assert english != portuguese


def test_a_text_without_a_translation_is_in_english() -> None:
    assert _("Nobody translated this, {name}.", name="Ana").to("pt") == (
        "Nobody translated this, Ana."
    )
    assert ngettext("{count} unknown thing", "{count} unknown things", 2).to("pt") == (
        "2 unknown things"
    )
