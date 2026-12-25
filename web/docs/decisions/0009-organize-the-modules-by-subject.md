---
date: 2026-12-25
status: accepted
---

# 0009. Organize the modules by subject

## Context

The first module, `accounts`, had the pages, the requests and the form fields of signing up, signing in, the devices signed in and confirming an email address, all in the same folder and the same files. The next modules will copy whatever the first ones do. The API had the same problem, and [divides its modules by subject](../../../api/docs/decisions/0007-organize-the-modules-by-subject.md).

## Decision

Divide `src/modules/` by subject, with the names of the API: a module with one subject is one folder, and a module with several holds one folder for each. What is `sign_up` there is `sign-up` here, as our files are named.

Every subject uses the same names for the same roles, and has only the files it needs. They are in [architecture.md](../architecture.md#modules-and-subjects).

What surrounds the pages is not a subject. The sidebar, the user menu in it and the top bar are in `src/layout/`, and the choices of language and theme are in `src/components/`. The sessions of the device stay in `src/session/`, because the API client needs them and does not depend on any module.

## Alternatives considered

- **One folder per module:** fewer folders, but `queries.ts` and the form fields grow with every subject, and it is hard to see what belongs together.
- **A folder per role (`pages/`, `queries/`, `forms/`):** short files, but one subject is spread over all of them.
- **Names of our own, by page:** closer to what a person sees, but whoever knows the API would have to learn a second map.

## Consequences

- Whoever finds a subject on one side finds it on the other.
- The subjects of the two sides are not always the same. A page may show several, as Your account shows the devices of `auth/sessions`, and a subject without a page or a request has no folder here.
- When a subject changes its name in the API, it changes here too.
