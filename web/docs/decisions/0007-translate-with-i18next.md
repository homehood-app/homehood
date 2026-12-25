---
date: 2026-12-24
status: accepted
---

# 0007. Translate with i18next

## Context

Homehood starts in English and Portuguese. The language follows the device unless the person chooses one, and the emails the API sends follow the app. A text that is missing in one of the languages should not reach anybody.

## Decision

Use i18next with react-i18next. The texts are TypeScript objects in `src/i18n/`, one file for each language. Portuguese is the reference: `Translation` is its shape, and English has to match it. The names of the texts are typed, so `t('signIn.titel')` does not compile.

Both languages are in the bundle. Numbers, dates and lists come from the browser's own `Intl`.

## Alternatives considered

- **Lingui and FormatJS:** the text is written in the component and extracted by a command. It reads well, but adds a build step and files to keep up to date.
- **Paraglide:** compiles each text into a function, for a smaller bundle. It is younger, and also generates files.
- **JSON files:** the usual format for translation services. We use none, and TypeScript checks objects without another step.

## Consequences

- Adding a language means adding a file, its name to `Language`, its own name to `LANGUAGE_NAMES`, and a line to `preferredLanguage`. From the third language on, load only the one in use.
- The choice belongs to the device, not to the account: another device follows its own language until somebody chooses there too.
