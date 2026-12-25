---
date: 2026-12-24
status: accepted
---

# 0005. Validate forms with React Hook Form and zod

## Context

Forms need to say what is wrong next to each field, in the person's language, before and after asking the API.

## Decision

Use React Hook Form for the forms and zod for their rules. The rules follow the ones in the API, which has the last word: a field it refuses shows its error in the same place. The messages come from our translations, never from zod or from the API.

zod also reads whatever the browser stored, since anything may be there.

## Alternatives considered

- **TanStack Form:** the same family as the router, with stronger types, but it needs more code for each field.
- **The browser's own validation:** no library, but its messages follow the browser's language and style, and screen readers announce them unevenly.

## Consequences

- A limit that changes in the API, such as the size of a password, changes in `src/modules/accounts/fields.ts` too. If only the API changes, its answer still shows on the field, with a less exact text.
