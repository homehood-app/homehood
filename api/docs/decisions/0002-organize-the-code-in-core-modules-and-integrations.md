---
date: 2026-12-20
status: superseded
---

# 0002. Organize the code in core, modules and integrations

Superseded by [0007. Organize the modules by subject](0007-organize-the-modules-by-subject.md), which keeps the three layers and changes how the modules are divided.

## Context

The API will grow one product module at a time (household, accounts, tasks, routines). The code needs a layout where it is obvious where something goes, that follows the specs' modules, and that keeps central infrastructure apart from the domain.

## Decision

`src/` is the application package itself, and it holds three layers:

- `core/` for what the whole application relies on: configuration, database, logging, error handling.
- `modules/` for the domain, one package per module, named after the modules in the specs. Infrastructure routes such as `health` are modules too.
- `integrations/` for clients of outside services.

The project is not installed as a package (`package = false`), and imports start with `src.`.

The layout follows the one already used in earlier FastAPI projects by the team. The details are in [architecture.md](../architecture.md).

## Alternatives considered

- **A named package inside `src/` (`src/homehood_api/`):** the standard layout for a Python library, but it adds a folder level that an application that is never installed does not need.
- **No `src/` folder (`api/core/`, `api/modules/`):** puts the code next to the tooling files at the top of `api/`, which gets crowded.
- **Layers by technical role (`routers/`, `services/`, `models/`):** a feature is spread across folders, and the code stops matching the modules in the specs.

## Consequences

- Each spec module has one obvious home in the code.
- Imports read `from src.core.config import settings`, which is a little unusual for Python but clear.
- Running anything needs the `api/` folder on the path. pytest does it through `pythonpath`, and the scripts run with `python -m` from `api/`.
