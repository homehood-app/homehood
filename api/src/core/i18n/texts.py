"""The texts the API writes to people, in the language of each one.

The code has the English text, marked with `_` or `ngettext`. The other languages are in
`src/locales/`, in one gettext catalog for each module. `make messages` keeps them in step with
the code.
"""

from dataclasses import dataclass, field

from src.core.i18n.catalogs import catalog_of
from src.core.i18n.language import Language


@dataclass(frozen=True)
class Text:
    """A text to translate when it is written, once the language of the person is known."""

    singular: str
    plural: str | None = None
    values: dict[str, int | str] = field(default_factory=dict)

    def to(self, language: Language) -> str:
        """Write the text in a language."""
        catalog = catalog_of(language)
        if self.plural is None:
            text = catalog.gettext(self.singular)
        else:
            text = catalog.ngettext(self.singular, self.plural, int(self.values["count"]))
        return text.format(**self.values)


def _(message: str, **values: int | str) -> Text:
    """Mark a text. Its values have names: `_("Sent to {email}.", email=email)`."""
    return Text(message, values=values)


def ngettext(singular: str, plural: str, count: int) -> Text:
    """Mark a text that changes with a number, which is `{count}` in it."""
    return Text(singular, plural, {"count": count})
