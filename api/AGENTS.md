# API: Agent Instructions

Read the [root AGENTS.md](../AGENTS.md) first, then [docs/architecture.md](docs/architecture.md) for the structure and where code goes.

## Stack

Python 3.14 and FastAPI, with uv, ruff, ty and pytest ([decision](docs/decisions/0001-use-fastapi-with-uv-ruff-ty-and-pytest.md)). Postgres with SQLModel, asyncpg and Alembic ([decision](docs/decisions/0003-use-postgres-with-sqlmodel-and-alembic.md)). Signing in with short access tokens and sessions in the database ([decision](docs/decisions/0005-sign-in-with-access-tokens-and-sessions.md)). Email through a provider, SMTP with aiosmtplib ([decision](docs/decisions/0004-send-email-over-smtp.md)).

## Rules

- `src/` is the application package: import with `from src.<...> import ...`.
- Put central infrastructure in `src/core/`, domain code in `src/modules/`, and clients for outside services in `src/integrations/`. A topic of `src/core/` becomes a folder when it needs a second file. Core never imports from modules or integrations, nor names what is theirs. Integrations never import from modules.
- Divide `src/modules/` by subject ([decision](docs/decisions/0007-organize-the-modules-by-subject.md)): one package per subject, with one router, one service and usually one entity. A module with several subjects holds one package for each, as `auth` does. When a subject wants a second service or router, make another subject.
- Use the file names in [docs/architecture.md](docs/architecture.md#modules-and-subjects): `router.py`, `requests.py`, `resources.py`, `service.py`, `entities.py`, `exceptions.py`, `dependencies.py`, and a file named after any other specific job. Name the service after the subject: `SessionsService`.
- Keep routes thin: the rules go in the subject's `service.py`.
- A subject uses another one through its service, never through its routes. Only its own service writes to its tables. Reading them in a join is fine.
- Give every router one tag, described in `TAGS` in `src/main.py`, and every route a `summary`.
- Every route returns a Pydantic model, so the contract is fully typed.
- A route function's name becomes its operation id, so keep route function names unique across the API.
- Raise an `AppError` subclass from `src.core.errors.exceptions` for an error the client should see.
- Give each error a `code` of its own, for clients to decide by, and a `message` for the person to read. Each route declares the ones it can raise: `responses=errors(TaskNotFoundError, ...)`.
- Write what people read in English, marked with `_` or `ngettext` from `src.core.i18n.texts`, then run `make messages` and translate it in the file of its module, in `src/locales/pt/`. Never write another language in the code. See [docs/architecture.md](docs/architecture.md#messages-and-languages).
- A route that needs somebody signed in asks for `CurrentAccountDep` from `src.modules.auth.sessions.dependencies`.
- A route that lets somebody guess a secret, or send email to an address they choose, uses a limit from `src.modules.rate_limits`. The client's address comes from `get_network` in `src.core.network`, never from a header.
- Never log a password, PIN, code, token, key or email address.
- Send every email in the language of the person, from `LanguageDep` in `src.core.i18n.language`.
- Read configuration through `settings` from `src.core.config`, never from `os.environ` directly.
- Send email through `EmailClientDep` from `src.integrations.email.dependencies`, and only when `settings.sends_email` is true.
- Every route has an end-to-end test in `tests/e2e/`, in the same place as its subject.

## Database rules

- Put database models in the subject's `entities.py`. Never return an entity from a route: return a resource.
- Get a session through `SessionDep` from `src.core.database.session`. Import `AsyncSession` from `sqlmodel.ext.asyncio.session` and query with `session.exec()`.
- Change tables only through a migration. Create it with `make makemigrations m="..."`, read it, correct it, and commit it with the entity it belongs to. Never edit a migration that is already on `main`: write a new one.
- Tests use the `session` and `client` fixtures, which roll everything back. Never connect to the database another way in a test that writes.
