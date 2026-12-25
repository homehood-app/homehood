"""The languages Homehood speaks. What the API writes in them is in texts.py."""

from typing import Annotated, Literal, get_args

from fastapi import Depends, Request

Language = Literal["en", "pt"]
DEFAULT_LANGUAGE: Language = "en"


def choose_language(accept_language: str | None) -> Language:
    """Choose the language somebody prefers, from an Accept-Language header.

    Regions make no difference: every Portuguese is answered in the one we have.
    """
    preferences: list[tuple[float, str]] = []
    for item in (accept_language or "").split(","):
        tag, _, parameter = item.partition(";")
        try:
            quality = float(parameter.strip().removeprefix("q=")) if parameter else 1.0
        except ValueError:
            continue
        preferences.append((quality, tag.strip().split("-")[0].lower()))
    # The sort keeps the order of the header between equal preferences.
    for quality, tag in sorted(preferences, key=lambda item: item[0], reverse=True):
        for language in get_args(Language):
            if quality > 0 and tag == language:
                return language
    return DEFAULT_LANGUAGE


def get_language(request: Request) -> Language:
    return choose_language(request.headers.get("accept-language"))


LanguageDep = Annotated[Language, Depends(get_language)]
