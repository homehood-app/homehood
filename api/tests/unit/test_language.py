import pytest

from src.core.i18n.language import choose_language


@pytest.mark.parametrize(
    ("header", "language"),
    [
        (None, "en"),
        ("", "en"),
        ("*", "en"),
        ("pt-BR", "pt"),
        ("PT-pt", "pt"),
        ("pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7", "pt"),
        ("en;q=0.5, pt;q=0.9", "pt"),
        ("fr, pt;q=0.4", "pt"),
        ("fr, de;q=0.4", "en"),
        ("pt;q=0, fr", "en"),
        ("pt;q=x", "en"),
        ("ptx", "en"),
    ],
)
def test_the_language_follows_the_header(header: str | None, language: str) -> None:
    assert choose_language(header) == language
