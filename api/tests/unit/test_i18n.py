from collections.abc import Iterator
from datetime import timedelta

import pytest

import src.main  # noqa: F401  Loads every exception.
from src.core.errors.exceptions import AppError
from src.core.i18n.language import Language
from src.core.i18n.texts import _, ngettext
from src.modules.rate_limits.exceptions import TooManyAttemptsError


def subclasses(error: type[AppError]) -> Iterator[type[AppError]]:
    for subclass in error.__subclasses__():
        yield subclass
        yield from subclasses(subclass)


ERRORS = sorted({AppError, *subclasses(AppError)}, key=lambda error: error.__qualname__)


@pytest.mark.parametrize("error", ERRORS)
def test_every_error_has_its_own_message_in_every_language(error: type[AppError]) -> None:
    message = (
        TooManyAttemptsError(timedelta(minutes=5)).message
        if error is TooManyAttemptsError
        # Not the one of the class it comes from, which would say something else.
        else vars(error)["message"]
    )

    english, portuguese = message.to("en"), message.to("pt")
    assert english
    assert portuguese
    assert english != portuguese


@pytest.mark.parametrize(
    ("seconds", "language", "wait"),
    [
        (0.2, "en", "1 second."),
        (0.2, "pt", "1 segundo."),
        (30, "en", "30 seconds."),
        (30, "pt", "30 segundos."),
        (59.5, "pt", "1 minuto."),
        (60, "en", "1 minute."),
        (61, "en", "2 minutes."),
        (61, "pt", "2 minutos."),
        (300, "pt", "5 minutos."),
    ],
)
def test_the_wait_is_rounded_up_and_agrees_with_its_number(
    seconds: float, language: Language, wait: str
) -> None:
    error = TooManyAttemptsError(timedelta(seconds=seconds))

    assert error.message.to(language).endswith(f" {wait}")


def test_a_text_without_a_translation_is_in_english() -> None:
    assert _("Nobody translated this, {name}.", name="Ana").to("pt") == (
        "Nobody translated this, Ana."
    )
    assert ngettext("{count} unknown thing", "{count} unknown things", 2).to("pt") == (
        "2 unknown things"
    )
