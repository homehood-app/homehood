---
date: 2026-12-25
status: accepted
---

# 0008. Translate messages in the API, with gettext

## Context

Homehood speaks English and Portuguese. The API writes two things that people read: emails and the messages of its errors. The messages were only in English, for developers, and the web app had its own text for each error code. A mobile app will come, and would have to write all of them again.

## Decision

The API writes every message in the language of the person, from the `Accept-Language` header, and its clients show it. The `code` of an error is still what a client decides by.

The texts use **gettext**, which is in Python's standard library, with **Babel** for the catalogs:

- The English text is the source. It stays in the code, on the exception or the email it belongs to, marked with `_` or `ngettext`.
- Each other language has a folder in `src/locales/`, with one file for each module. Nothing in the code is in another language.
- A marked text is translated when it is written, once the language of the request is known.
- The API reads the files when it starts and compiles them in memory, so there are no compiled files to commit or to build.
- `make messages` updates the files from the code, and `make check` and CI fail when a translation is missing, is marked as fuzzy or has other placeholders.

## Alternatives considered

- **Each client translates by code**, as the web app did: the texts stay close to the screens, but every client repeats them, and a new code shows a generic text until all of them are updated.
- **Both languages in the exception:** the type checker finds what is missing and there is no tool to learn, but every new language changes every file, and somebody who translates has to edit Python.
- **JSON files with keys, with python-i18n:** simple files, but the code shows a key rather than the text, and the library had no release since 2020.
- **One file for each language:** the usual way of gettext, but it grows with every module, and two branches that add texts would often change the same lines.
- **Fluent, with fluent.runtime:** the best grammar of them all, but its Python library had no release since March 2023, and our texts need only plurals.

## Consequences

- A text is written once, for the web app and for the mobile app to come. Changing one takes a release of the API.
- The same English text in two modules is in two files, and has to have the same translation in both.
- Clients still have their own text for what does not come from the API, such as having no connection.
- Changing an English text asks for its translation to be seen again.
- A client that changes its language keeps old messages in the old one. The web app takes them away.
- Babel is a dependency of the running API, not only of development.
