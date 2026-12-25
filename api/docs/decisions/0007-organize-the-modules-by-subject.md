---
date: 2026-12-25
status: accepted
---

# 0007. Organize the modules by subject

## Context

[Decision 0002](0002-organize-the-code-in-core-modules-and-integrations.md) gave each module of the specs one package in the code, with one file per role. The first one, `accounts`, showed the problem: for the specs, signing up, sessions, the account and confirming an email address are one thing. In the code they are several, and they ended up in the same `router.py`, `entities.py` and `service.py`. The next modules will copy whatever the first ones do.

## Decision

The three layers of 0002 stay: `core/`, `modules/` and `integrations/`, in an application package called `src/` that is not installed. What changes is how `modules/` is divided:

- **The unit is a subject**, such as signing up or the sessions of an account. A subject is one package, with one router, one group in the contract, one service and usually one entity.
- **Every subject has the same file names**, and only the ones it needs. What a request may hold is in `requests.py`, beside `resources.py` with what the API answers. It used to be `schemas.py`, a name that says neither.
- **A module with one subject is that package.** A module with several holds one package for each, as `auth` does.
- **Modules are named after what the code does.** They do not have to match the modules of the specs.

A second service, a second router or an entity that has nothing to do with the first means there is another subject, and it gets its own package.

The files and the rules between subjects are in [architecture.md](../architecture.md#modules-and-subjects).

## Alternatives considered

- **Keep one package per module of the specs:** the largest modules would have the largest files, and everything would depend on everything inside them.
- **A folder per role inside the module (`auth/entities/`, `auth/routers/`):** short files, but one subject is spread over five folders. It is the layout by technical role that 0002 already refused, one level down.
- **Only flat modules (`sessions/`, `sign_up/`, `confirmation_codes/`):** simpler, but the list grows with every subject and no longer shows which of them belong together.

## Consequences

- A change to one subject touches one small folder.
- Finding the code of a rule in the specs takes one more step, because the names may differ. [architecture.md](../architecture.md#modules-and-subjects) says what each module holds.
- Imports are longer: `from src.modules.auth.sessions.dependencies import CurrentAccountDep`.
- `src/core/database/discovery.py` looks for `entities.py` at any depth.
- Somebody has to notice when a subject becomes two. The size of its service is the first sign.
