---
date: 2026-12-23
status: accepted
---

# 0003. Use Postgres with SQLModel and Alembic

## Context

The API needs to store the household's data. The data is relational (households, members, tasks and routines refer to each other), and several people change it at the same time. The API runs on FastAPI with async routes, and everything in development runs in Docker. Homehood is also meant to be self-hosted, so the database has to be free and easy to run.

## Decision

- **Postgres 18**, as the `db` service in `compose.yaml` and as a service in CI.
- **SQLModel** for the database models (`entities.py`) and queries, on top of SQLAlchemy.
- **asyncpg** as the driver, through SQLAlchemy's async engine.
- **Alembic** for migrations, generated from the entities and then reviewed by hand. In development a one-shot `migrate` service applies them before the API starts.
- **Tests run against a real Postgres**, in a separate `homehood_test` database. The end-to-end tests use httpx's `AsyncClient` instead of the `TestClient` named in [0001](0001-use-fastapi-with-uv-ruff-ty-and-pytest.md), because the test and the API must share one event loop to share one database session. The rest of 0001 stands.

## Alternatives considered

- **Plain SQLAlchemy models:** more mature, better documented and without SQLModel's gaps listed below. SQLModel was preferred because entities read like the Pydantic models used everywhere else in the API, with less code per column. It is a thin layer, so a model that needs something SQLModel does not offer can use SQLAlchemy directly.
- **SQLite:** nothing to run, which is attractive for self-hosting. It allows one writer at a time, can change an existing table only in limited ways, which makes migrations harder, and would need care to share between more than one API process.
- **psycopg:** a solid driver that works both sync and async, so Alembic would not need an async setup. asyncpg was preferred because it is built for async only and is already used in earlier projects by the team. Changing later means changing the driver name in `database_url` and the dependency.

## Consequences

- `make up` still needs no setup: the development credentials are defaults in `compose.yaml`.
- `make test` needs the database, so it starts it. Linting, type checking and exporting the contract do not.
- SQLModel has costs to keep in mind:
  - It is still on 0.0.x versions, so an update may break things, and it can lag behind new SQLAlchemy and Pydantic releases.
  - A model with `table=True` does not validate its data when it is created. Validation belongs in the module's `schemas.py`.
  - Type checkers see `Task.title` as a `str` and not as a column, so some queries need `col()` from SQLModel.
  - Its docs barely cover async, so the SQLAlchemy docs are often the ones to read.
  - It makes it easy to use one class as both the table and the API response. Do not: entities stay in `entities.py` and routes return resources, so a change to a table never changes the contract by accident.
- Autogenerate misses some changes, such as a renamed column, which it sees as one dropped and one added. Read every migration before you commit it.
- Moving to a new major version of Postgres needs the data to be migrated, and a change in both `compose.yaml` and `.github/workflows/api.yml`.
