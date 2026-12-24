# API Architecture

## Folder structure

```
api/
├── src/                   # the application package: imports start with `src.`
│   ├── main.py            # create_app(): builds the FastAPI app and includes every router
│   ├── migrate.py         # applies the pending migrations
│   ├── core/              # what the whole application relies on
│   │   ├── config.py      # settings
│   │   ├── database.py    # the engine, the sessions and SessionDep
│   │   ├── discovery.py   # finds the entities of every module
│   │   ├── logging.py     # logging setup
│   │   └── exceptions.py  # AppError and the error handlers
│   ├── modules/           # the domain, one package per module
│   │   └── health/
│   └── integrations/      # clients for outside services, one package each
│       └── email/         # sends email: the client, and a provider per service
├── migrations/
│   ├── env.py             # how Alembic connects and finds the entities
│   ├── script.py.mako     # the template of a new migration
│   └── versions/          # the migrations, in the order they apply
├── tests/
│   ├── conftest.py        # selects the test database and provides `session` and `client`
│   ├── e2e/               # tests through HTTP
│   └── unit/              # tests of one function or class
├── scripts/
│   └── export_openapi.py  # writes openapi.json
├── alembic.ini
├── openapi.json           # the API contract, generated and committed
├── pyproject.toml
└── uv.lock
```

`src/` is a regular package rather than a folder holding a package, and the project is not installed (`package = false` in `pyproject.toml`). Tests and scripts import it from the `api/` folder, which pytest adds to the path through `pythonpath = ["."]`.

## The three layers

**`core/`** holds what is central to the application but is not part of the domain: configuration, database access, logging and error handling. Anything in `core/` may be used from anywhere.

**`modules/`** holds the domain. Each package matches a module in [specs/modules/](../../specs/modules/) and has its name (`household`, `accounts`, `tasks`, `routines`). Infrastructure routes, such as `health`, are modules too. A module holds the files it needs, from this list:

| File | What it holds |
| --- | --- |
| `router.py` | The module's routes. Thin: parse the request, call the service, return a resource. |
| `resources.py` | Pydantic models the API returns |
| `schemas.py` | Pydantic models the API receives |
| `service.py` | The module's rules, the ones written in its `rules.md` in the specs |
| `dependencies.py` | FastAPI dependencies, such as building the service |
| `entities.py` | Database models: SQLModel classes with `table=True` |

**`integrations/`** holds clients for services outside Homehood, such as email or push notifications. Modules use integrations. Integrations never import from modules.

Modules may use each other through their services, never by reaching into another module's entities or routes.

## How a request flows

1. `src/main.py` builds the app with `create_app()`: it sets up logging, registers the error handlers and includes each module's router.
2. A request reaches a route in `modules/<module>/router.py`. FastAPI validates the body against the route's schema and resolves its dependencies.
3. The route calls the module's service, which applies the rules.
4. The route returns a resource, which FastAPI turns into JSON and checks against the route's declared return type.
5. If anything raises an `AppError`, the handler in `core/exceptions.py` turns it into a JSON error with its status code. Any other exception is logged and returned as a 500.

## Errors

Every error the API returns has the same shape:

```json
{ "error": { "code": "not_found", "message": "Resource not found.", "details": null } }
```

To return an error, raise a subclass of `AppError` from `src.core.exceptions` (`BadRequestError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, `ServiceUnavailableError`), or add a new subclass there with its own `status_code` and `code`.

`ErrorResource` describes that shape. To show an error in the contract, declare it on the route: `responses={503: {"model": ErrorResource}}`.

## Database

The API stores its data in Postgres, through SQLModel and asyncpg. See [the decision](decisions/0003-use-postgres-with-sqlmodel-and-alembic.md).

`src/core/database.py` creates one engine for the whole application, which `create_app()` closes on shutdown. A service receives its session through `SessionDep`, in the module's `dependencies.py`. Each request gets its own session, and nothing is saved until the service calls `commit()`.

Two routes report on the API's health:

- `GET /health` says the API is up. It never touches the database.
- `GET /health/ready` says the API can serve requests. It returns a 503 when the database does not answer within 5 seconds.

### Migrations

The tables change only through the migrations in `migrations/versions/`. To change them:

1. Edit the module's `entities.py`. Alembic finds every `src/modules/*/entities.py` on its own.
2. Run `make makemigrations m="create tasks"`. It compares the entities with the development database and writes a migration. If the database is behind, run `make migrate` first.
3. Read the migration and correct it: autogenerate does not see everything, such as a renamed column.
4. Run `make migrate` to apply it. `make downgrade` undoes the last one.

`make up` applies the pending migrations before the API starts. Constraints and indexes get their names from the naming convention in `src/core/database.py`, so a later migration can refer to them.

## Email

`src/integrations/email/` sends email, in two parts:

- **`EmailClient`** is what modules use. It writes the message, reports failures and knows nothing about how the message travels.
- **An `EmailProvider`** delivers the message. Each service is a subclass in `providers/`. Today there is one, `SmtpEmailProvider`.

`EMAIL_PROVIDER` says which provider an installation uses, and `create_email_provider()` in `dependencies.py` builds it. See [the decision](decisions/0004-send-email-over-smtp.md), which also says how to add a provider.

A module receives the client through `EmailClientDep`, in its `dependencies.py`, and sends one message to one address:

```python
await email_client.send(to=address, subject="...", text="...", html="...")
```

- An installation may send no email. Check `settings.sends_email` first: sending when it is off raises `EmailDisabledError`, which is a mistake in the code and becomes a 500.
- When the message cannot be sent, `send()` raises `EmailNotSentError`, which becomes a 503 with the code `email_not_sent`. The log says what went wrong, without the recipient or the content.
- The message is sent during the request, which waits for the provider.

In development, every email goes to Mailpit at http://localhost:8025.

## Tests

The tests run against a real Postgres, always in the `homehood_test` database: `tests/conftest.py` sets `POSTGRES_DB` to a name that ends in `_test` before anything imports `src`. The migrations are applied once per run.

Email is off in the tests. The ones for the email client use a fake provider, the ones for the SMTP provider start their own server, and a test of a module replaces `get_email_client` through `app.dependency_overrides`.

The `session` fixture opens a transaction and rolls it back after the test, so tests never see each other's data. A `commit()` in the code under test only releases a savepoint inside that transaction. The `client` fixture gives the API that same session, so a test can prepare data with `session` and read it through HTTP. Tests are async functions, and the whole run shares one event loop.

## Configuration

`src/core/config.py` reads settings from environment variables, or from `api/.env` when it exists. Code reads them through the `settings` object, never from `os.environ`. Tests set `ENVIRONMENT=test` and the test database in `tests/conftest.py` before anything imports `src`, because settings are read once, at import time.

The `POSTGRES_*` settings say where the database is. Their defaults match the development credentials.

In development, `compose.yaml` passes the containers the values in the root `.env.development`, then the ones in an optional root `.env`. Both win over `api/.env`. See [the root docs](../../docs/monorepo.md#configuration).

The email settings say how the installation sends email:

| Setting | Meaning |
| --- | --- |
| `EMAIL_PROVIDER` | The service that delivers email. Only `smtp` for now. Unset or empty, the installation sends no email, whatever the other settings say |
| `EMAIL_FROM` | The sender, as `homehood@example.com` or `Homehood <homehood@example.com>`. Required with `EMAIL_PROVIDER` |
| `SMTP_HOST` | The mail server. Required when the provider is `smtp` |
| `SMTP_PORT` | 587 by default |
| `SMTP_SECURITY` | `starttls` (default, usually port 587), `tls` (usually port 465) or `none` |
| `SMTP_USERNAME`, `SMTP_PASSWORD` | Set both or neither |
| `SMTP_TIMEOUT_SECONDS` | How long sending one email may take: 10 by default |

The API does not start when these settings contradict each other.

## The contract

FastAPI generates the OpenAPI document from the routes and their models. Each operation's id is the route function's name (set in `create_app()`), so route function names must be unique across the API. `scripts/export_openapi.py` writes the document to `openapi.json`, which the web app turns into its API types. See [the root docs](../../docs/monorepo.md#the-api-contract) for the whole flow.
