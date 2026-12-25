# API Architecture

## Folder structure

```
api/
├── src/                   # the application package: imports start with `src.`
│   ├── main.py            # create_app(): builds the FastAPI app and includes every router
│   ├── migrate.py         # applies the pending migrations
│   ├── core/              # what the whole application relies on
│   │   ├── clock.py       # the time now
│   │   ├── config.py      # settings
│   │   ├── logging.py     # logging setup
│   │   ├── network.py     # where a request comes from
│   │   ├── database/
│   │   │   ├── engine.py      # the engine, and how constraints are named
│   │   │   ├── session.py     # the sessions and SessionDep
│   │   │   └── discovery.py   # finds the entities of every subject
│   │   ├── errors/
│   │   │   ├── exceptions.py  # AppError and the errors any subject can raise
│   │   │   ├── handlers.py    # turns errors into answers
│   │   │   └── resources.py   # the body of an error
│   │   ├── i18n/
│   │   │   ├── language.py    # Portuguese or English, from the request
│   │   │   ├── texts.py       # marks the texts people read, and writes them
│   │   │   └── catalogs.py    # reads the translations
│   │   └── security/
│   │       ├── passwords.py   # hashes of passwords
│   │       ├── tokens.py      # access and refresh tokens
│   │       └── hashes.py      # hashes with a key, and comparing them
│   ├── locales/           # the translations, one folder for each language
│   ├── modules/           # the domain, one package per module
│   │   ├── accounts/      # the accounts themselves
│   │   ├── auth/          # a module with several subjects
│   │   │   ├── confirmation_codes/
│   │   │   ├── sessions/
│   │   │   └── sign_up/
│   │   ├── health/
│   │   └── rate_limits/   # how often something can be tried
│   └── integrations/      # clients for outside services, one package each
│       └── email/         # sends email: the client, and a provider per service
├── migrations/
│   ├── env.py             # how Alembic connects and finds the entities
│   ├── script.py.mako     # the template of a new migration
│   └── versions/          # the migrations, in the order they apply
├── tests/
│   ├── conftest.py        # selects the test database and provides `session` and `client`
│   ├── e2e/               # tests through HTTP, in the same places as the subjects
│   └── unit/              # tests of one function or class
├── scripts/
│   ├── export_openapi.py  # writes openapi.json
│   └── messages.py        # updates and checks the files in src/locales/
├── alembic.ini
├── openapi.json           # the API contract, generated and committed
├── pyproject.toml
└── uv.lock
```

`src/` is a regular package rather than a folder holding a package, and the project is not installed (`package = false` in `pyproject.toml`). Tests and scripts import it from the `api/` folder, which pytest adds to the path through `pythonpath = ["."]`.

## The three layers

**`core/`** holds what is central to the application but is not part of the domain: configuration, database access, logging and error handling. Anything in `core/` may be used from anywhere.

A topic of `core/` with one file is that file. When it needs a second one it becomes a folder, and each file in it has one job and is named after it. Import from the file itself, such as `src.core.database.session`: the `__init__.py` files are empty.

**`modules/`** holds the domain, divided by subject. See [below](#modules-and-subjects). Infrastructure, such as `health` and `rate_limits`, are modules too.

**`integrations/`** holds clients for services outside Homehood, such as email or push notifications. Modules use integrations. Integrations never import from modules.

## Modules and subjects

A **subject** is one thing the API takes care of, such as the sessions of an account. It is one package, with one router, one group in the contract, one service and usually one entity. A module with one subject is that package. A module with several holds one package for each, and at its top only what they all share. See [the decision](decisions/0007-organize-the-modules-by-subject.md).

| Subject | What it takes care of | Group in the contract |
| --- | --- | --- |
| `health` | Whether the API is running | Health |
| `rate_limits` | How often something can be tried | |

Every subject uses the same file names, and has only the files it needs:

| File | What it holds |
| --- | --- |
| `router.py` | The routes. Thin: take the request, call the service, return a resource |
| `requests.py` | Pydantic models of what the API receives, which validate it |
| `resources.py` | Pydantic models of what the API returns. `of()` builds one from what the service gives |
| `service.py` | The rules, in a class named after the subject: `SignUpService` |
| `entities.py` | Database models: SQLModel classes with `table=True` |
| `exceptions.py` | The errors, each with its own `code` |
| `dependencies.py` | FastAPI dependencies, such as building the service |

A specific job gets a file named after it: `limits.py` for how often something can be tried, and `fields.py` in `accounts`, for what a name, an address and a password accept.

### Between subjects

- A subject uses another one through its service. It never calls its routes.
- Only a subject's own service writes to its tables. Another one may receive its entities, and read them in a join when that saves a query.
- Dependencies go one way: when one subject uses another, the other never uses it back.

### Adding a subject

1. Create its package: `src/modules/<module>/`, or `src/modules/<module>/<subject>/` when the module has several. When a second subject appears in a module that is one package, move the first one into a package of its own too.
2. Add the files it needs. Alembic finds `entities.py` on its own.
3. Create the router with a prefix and one tag: `APIRouter(prefix="/tasks", tags=["Tasks"])`. Include it in `create_app()`, in `src/main.py`, and describe the tag in `TAGS`, which also sets the order of the groups.
   A path is plural for what the caller has several of, such as `/sessions`, and singular for the one they are dealing with, such as `/account` and `/sign-up`. The id of something that belongs to no account yet goes in the body, not in the path.
4. Give each route a `summary`, and declare its errors in the contract.
5. Test it in `tests/e2e/`, in a file with the same place and name.

A second service, a second router or an entity that has nothing to do with the first is the sign of another subject.

## How a request flows

1. `src/main.py` builds the app with `create_app()`: it sets up logging, registers the error handlers and includes each module's router.
2. A request reaches a route in the `router.py` of its subject. FastAPI validates the body against the route's request model and resolves its dependencies.
3. The route calls the subject's service, which applies the rules.
4. The route returns a resource, which FastAPI turns into JSON and checks against the route's declared return type.
5. If anything raises an `AppError`, the handler in `core/errors/handlers.py` turns it into a JSON error with its status code. Any other exception is logged and returned as a 500.

## Errors

Every error the API returns has the same shape:

```json
{ "error": { "code": "not_found", "message": "Resource not found.", "details": null } }
```

`message` is for the person to read, in [their language](#messages-and-languages). `code` is for the client to decide by, so it never changes meaning. When some fields are not valid, the answer is a 422 with the code `invalid_request`, and `details` lists the `field`, `code` and `message` of each one. It never repeats what was sent, which may be a password: the texts are ours, chosen by the type of the error in Pydantic, in `core/errors/handlers.py`. An address that does not exist and an unexpected error answer in the same shape.

To return an error, raise a subclass of `AppError` from `src.core.errors.exceptions` (`BadRequestError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, `ServiceUnavailableError`), or add a subclass with its own `code` and `message` to the `exceptions.py` of your subject:

```python
class EmailInUseError(ConflictError):
    code = "email_in_use"
    message = _("This email already has an account.")
```

`ErrorResource` describes that shape. To show an error in the contract, declare it on the route: `responses={503: {"model": ErrorResource}}`.

## Messages and languages

People read the messages of the errors and the emails, so [the API translates them](decisions/0008-translate-messages-in-the-api-with-gettext.md). The language comes from `Accept-Language`, through `src/core/i18n/language.py`: Portuguese or English, and English for any other. An error says which one it is in, in `Content-Language`.

The English text is in the code, marked with one of two functions from `src/core/i18n/texts.py`. Both give a `Text`, and `to(language)` writes it:

```python
_("Your confirmation code is {code}", code=code)
ngettext("Try again in {count} minute.", "Try again in {count} minutes.", minutes)
```

The error handlers call `to()` for the errors. An email does it in its `emails.py`, with the language that the route got from `LanguageDep`. Write the text itself inside the function, never a variable or an f-string: the files are made from what is there.

The translations are in `src/locales/<language>/`, one file for each module: a text of `src/modules/auth/` is in `auth.po`, with the ones of every subject of `auth`. What is in `core/` is in `core.po`, and the integrations share `integrations.po`. The API reads all of them when it starts.

**To add or change a text:**

1. Write it in the code, in English.
2. Run `make messages`. It adds the text to the file of its module, such as `src/locales/pt/auth.po`, and says what is not translated.
3. Translate it there, with the same placeholders. If the text only changed, its old translation is marked `fuzzy`: correct it and delete the mark.
4. Restart the API to see it, because the dev server reloads only for Python files.

Portuguese is Brazilian, and speaks as the app does: short sentences, everyday words, "você".

**To add a language,** add it to `Language` in `src/core/i18n/language.py`, run `make messages` and translate the new files.

`make messages` also creates the file of a new module, removes one that has no texts left, and takes the translations along when code moves to another module. Never create or move these files by hand.

`make check` and CI fail when a file is out of date, or when a translation is missing, is `fuzzy` or has other placeholders. They also fail when a text that two modules have is translated in two ways, because only one of them would show.

## Database

The API stores its data in Postgres, through SQLModel and asyncpg. See [the decision](decisions/0003-use-postgres-with-sqlmodel-and-alembic.md).

`src/core/database/engine.py` creates one engine for the whole application, which `create_app()` closes on shutdown. A service receives its session through `SessionDep`, in the `dependencies.py` of its subject. Each request gets its own session, and nothing is saved until the service calls `commit()`.

Two routes report on the API's health:

- `GET /health` says the API is up. It never touches the database.
- `GET /health/ready` says the API can serve requests. It returns a 503 when the database does not answer within 5 seconds.

### Migrations

The tables change only through the migrations in `migrations/versions/`. To change them:

1. Edit the subject's `entities.py`. Alembic finds every `entities.py` under `src/modules/` on its own.
2. Run `make makemigrations m="create tasks"`. It compares the entities with the development database and writes a migration. If the database is behind, run `make migrate` first.
3. Read the migration and correct it: autogenerate does not see everything, such as a renamed column.
4. Run `make migrate` to apply it. `make downgrade` undoes the last one.

`make up` applies the pending migrations before the API starts. Constraints and indexes get their names from the naming convention in `src/core/database/engine.py`, so a later migration can refer to them.

## Accounts and signing in

`src/modules/accounts/` holds the accounts, and `src/modules/auth/` how people get one and prove it is theirs. The rules are in [the specs](../../specs/modules/accounts/rules.md), and the reasons for the design in [the decision](decisions/0005-sign-in-with-access-tokens-and-sessions.md).

| Table | What it holds |
| --- | --- |
| `accounts` | The full accounts |
| `device_sessions` | Each account signed in on each device, with the hash of its refresh token |
| `pending_sign_ups` | Sign-ups that wait for their code. Erased after a day, when somebody else signs up |
| `confirmation_codes` | The last code sent for a sign-up or for an account, as a keyed hash |

## Limits on attempts

`src/modules/rate_limits/` counts attempts in Postgres. See [the decision](decisions/0006-limit-attempts-in-postgres.md). Whoever goes past a limit gets a 429 with the code `too_many_attempts` and a `Retry-After` header, in seconds.

These are technical protections, so they are here and not in the specs.

A network is an IPv4 address or an IPv6 /64. No limit counts by account.

Uses come back one at a time, never all together.

### Behind a proxy

The API sees the address of whoever connects to it. Behind a reverse proxy, that is the proxy, so everybody shares the limits of one network. To avoid it, set `FORWARDED_ALLOW_IPS` to the address of the proxy, or to its network, such as `172.18.0.0/16`. The server, uvicorn, then takes the client's address from the `X-Forwarded-For` header, and only on requests from there. Separate several with commas.

- By default only a proxy on the same machine is trusted (`127.0.0.1`). From anywhere else the header is ignored, because anybody can send it.
- Never set it to `*` or to a network that clients are in: they could choose their own address.
- The API logs a warning when a request has that header and comes from an address it does not trust.

In development, every request through the web app comes from Vite, so it shares the limits of one network. To start over, run `delete from rate_limits;` in `make db-shell`.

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

`src/core/config.py` reads settings from environment variables, or from `api/.env` when it exists. Code reads them through the `settings` object, never from `os.environ`. Tests set `ENVIRONMENT=test`, a secret of their own and the test database in `tests/conftest.py` before anything imports `src`, because settings are read once, at import time.

The `POSTGRES_*` settings say where the database is. Their defaults match the development credentials.

In development, `compose.yaml` passes the containers the values in the root `.env.development`, then the ones in an optional root `.env`. Both win over `api/.env`. See [the root docs](../../docs/monorepo.md#configuration).

The settings of the accounts:

| Setting | Meaning |
| --- | --- |
| `AUTH_SECRET` | Required, with at least 32 characters. Signs the access tokens. Generate one with `openssl rand -base64 48`. Changing it signs nobody out |
| `FORWARDED_ALLOW_IPS` | The proxies whose `X-Forwarded-For` header is trusted. Read by uvicorn, not by `config.py`. See [Behind a proxy](#behind-a-proxy) |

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
