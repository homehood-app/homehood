# API: Agent Instructions

Read the [root AGENTS.md](../AGENTS.md) first, then [docs/architecture.md](docs/architecture.md) for the structure and where code goes.

## Stack

Python 3.14 and FastAPI, with uv, ruff, ty and pytest ([decision](docs/decisions/0001-use-fastapi-with-uv-ruff-ty-and-pytest.md)). Postgres with SQLModel, asyncpg and Alembic ([decision](docs/decisions/0003-use-postgres-with-sqlmodel-and-alembic.md)). Email through a provider, SMTP with aiosmtplib ([decision](docs/decisions/0004-send-email-over-smtp.md)).

## Rules

- `src/` is the application package: import with `from src.<...> import ...`.
- Put central infrastructure in `src/core/`, domain code in `src/modules/<module>/` named after the module in the specs, and clients for outside services in `src/integrations/`. Integrations never import from modules.
- Keep routes thin: the rules go in the module's `service.py`.
- A module uses another module only through that module's service, never through its routes or entities.
- Every route returns a Pydantic model, so the contract is fully typed.
- A route function's name becomes its operation id, so keep route function names unique across the API.
- Raise an `AppError` subclass from `src.core.exceptions` for an error the client should see.
- Read configuration through `settings` from `src.core.config`, never from `os.environ` directly.
- Send email through `EmailClientDep` from `src.integrations.email.dependencies`, and only when `settings.sends_email` is true.
- Every route has an end-to-end test in `tests/e2e/`.

## Database rules

- Put database models in the module's `entities.py`. Never return an entity from a route: return a resource.
- Get a session through `SessionDep` from `src.core.database`. Import `AsyncSession` from `sqlmodel.ext.asyncio.session` and query with `session.exec()`.
- Change tables only through a migration. Create it with `make makemigrations m="..."`, read it, correct it, and commit it with the entity it belongs to. Never edit a migration that is already on `main`: write a new one.
- Tests use the `session` and `client` fixtures, which roll everything back. Never connect to the database another way in a test that writes.
