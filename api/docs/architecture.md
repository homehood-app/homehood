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
│   │   │   ├── exceptions.py  # AppError, and one error for each kind of answer
│   │   │   ├── handlers.py    # turns errors into answers
│   │   │   ├── resources.py   # the body of an error
│   │   │   └── contract.py    # how routes declare their errors in the contract
│   │   ├── i18n/
│   │   │   ├── language.py    # Portuguese or English, from the request
│   │   │   ├── texts.py       # marks the texts people read, and writes them
│   │   │   └── catalogs.py    # reads the translations
│   │   └── security/
│   │       ├── passwords.py   # hashes of passwords
│   │       └── hashes.py      # hashes with a key, and comparing them
│   ├── locales/           # the translations, one folder for each language
│   ├── modules/           # the domain, one package per module
│   │   ├── accounts/      # the accounts themselves
│   │   ├── auth/          # a module with several subjects
│   │   │   ├── confirmation_codes/
│   │   │   ├── email_confirmation/
│   │   │   ├── passwords/
│   │   │   ├── pins/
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

`core/` knows nothing of the domain: it never imports from `modules/` or `integrations/`, which a test checks, and it never names what is theirs either, such as an account, a PIN or an email that was not sent. What several subjects share still belongs to one of them, and the others import it from there. So `core/security/` has the generic parts, such as a hash with a key, and each subject makes its own codes, keys and tokens with them.

A topic of `core/` with one file is that file. When it needs a second one it becomes a folder, and each file in it has one job and is named after it. Import from the file itself, such as `src.core.database.session`: the `__init__.py` files are empty.

**`modules/`** holds the domain, divided by subject. See [below](#modules-and-subjects). Infrastructure, such as `health` and `rate_limits`, are modules too.

**`integrations/`** holds clients for services outside Homehood, such as email or push notifications. Modules use integrations. Integrations never import from modules.

## Modules and subjects

A **subject** is one thing the API takes care of, such as the sessions of an account. It is one package, with one router, one group in the contract, one service and usually one entity. A module with one subject is that package. A module with several holds one package for each, and at its top only what they all share. See [the decision](decisions/0007-organize-the-modules-by-subject.md).

| Subject | What it takes care of | Group in the contract |
| --- | --- | --- |
| `accounts` | The accounts themselves | Account |
| `auth/sign_up` | Signing up, until there is an account | Sign-up |
| `auth/sessions` | Signing in and out, the devices signed in, and the accounts on one device: which there are, opening and closing them | Sessions |
| `auth/pins` | Turning a PIN on, changing it and turning it off. Checking PINs, and what is open, for `sessions` | PIN |
| `auth/passwords` | Checking the password of an account, with its limits, for `sessions` and `pins` | |
| `auth/confirmation_codes` | Sending codes by email and checking them, for whoever needs one | |
| `auth/email_confirmation` | Confirming the address of an account that already exists | Email confirmation |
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

A specific job gets a file named after it: `limits.py` for how often something can be tried, `emails.py` for the emails it sends, `cookies.py` and `tokens.py` in `sessions`, `codes.py` in `confirmation_codes`, `hashes.py` in `pins`, and `fields.py` in `accounts`, for what a name, an address and a password accept.

### Between subjects

- A subject uses another one through its service. It never calls its routes.
- Only a subject's own service writes to its tables. Another one may receive its entities, and read them in a join when that saves a query: `sessions` does it with `accounts` and `pins`, on every request.
- Dependencies go one way: `sign_up` uses `sessions`, `confirmation_codes` and `accounts`, `email_confirmation` uses `confirmation_codes` and `accounts`, `sessions` uses `pins`, `passwords` and `accounts`, `pins` uses `passwords`, and `passwords` uses `accounts`. `pins` knows only the ids of the sessions. The exception is the routers: any of them may ask `auth.sessions` who is signed in, with `CurrentAccountDep` or `SignedInDep`, and the one of `pins` also answers with its `SignedInResource`.
- When two subjects need each other, look for what both need and give it a subject of its own, as `passwords` is for `sessions` and `pins`.
- Rows are always locked in the same order, so that two requests never wait for each other: the limits, then the session, then its PIN. Before checking a password, which uses the limits, nothing else stays locked.

### Adding a subject

1. Create its package: `src/modules/<module>/`, or `src/modules/<module>/<subject>/` when the module has several. When a second subject appears in a module that is one package, move the first one into a package of its own too.
2. Add the files it needs. Alembic finds `entities.py` on its own.
3. Create the router with a prefix and one tag: `APIRouter(prefix="/tasks", tags=["Tasks"])`. Include it in `create_app()`, in `src/main.py`, and describe the tag in `TAGS`, which also sets the order of the groups.
   A path is plural for what the caller has several of, such as `/sessions`, and singular for the one they are dealing with, such as `/account` and `/sign-up`. The id of something that belongs to no account yet goes in the body, not in the path.
4. Give each route a `summary`, and declare the exceptions it can raise with `errors()` from `src/core/errors/contract.py`. The exceptions, and whatever is made with `core/security/`, stay in the subject: nothing about it goes in `core/`.
5. Test it in `tests/e2e/`, in a file with the same place and name: `tests/e2e/auth/test_sessions.py`.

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

`ErrorResource` describes that shape. To show errors in the contract, declare on the route the exceptions it can raise:

```python
@router.delete("/{task_id}", responses=errors(*ACCOUNT_IN_USE, TaskNotFoundError, InvalidRequestError))
```

`errors()`, in `src/core/errors/contract.py`, takes the status, the code and the text from each class, so nothing is written twice. An error whose message depends on the case has a fixed `description` for the contract, and one that adds a header says so in `described_headers`: see `TooManyAttemptsError`.

Exceptions that go together have a name where they belong: `ACCOUNT_IN_USE` in `auth/sessions/dependencies.py`, for every route that asks who is signed in, and `WRONG_PROOF` in `auth/pins/exceptions.py`, for the ones that take a PIN or a password. `InvalidRequestError`, for a request with fields that are not valid, is in `core/`, because the handler answers it.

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

**To add a language,** add it to `Language` in `src/core/i18n/language.py`, run `make messages` and translate the new files. The web app needs the language too: see [its docs](../../web/docs/architecture.md#languages).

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

`src/modules/accounts/` holds the accounts, and `src/modules/auth/` how people get one and prove it is theirs: signing up, signing in, the devices signed in, PINs, and confirming an email address. The rules are in [the specs](../../specs/modules/accounts/rules.md), and the reasons for the design in [the decision](decisions/0005-sign-in-with-access-tokens-and-sessions.md).

A route that needs somebody signed in asks for their account. It answers 401 without one, and 403 when the account has a PIN on the device and is closed:

```python
async def list_tasks(
    account: CurrentAccountDep, service: TasksServiceDep
) -> list[TaskResource]: ...
```

- **The access token** is a JWT that lasts 10 minutes. The client keeps it in memory and sends it as `Authorization: Bearer <token>`.
- **The refresh token** comes in a cookie that scripts cannot read, one cookie for each account signed in on the browser. `POST /sessions/{session_id}/refresh` exchanges it for a new one, with a new access token. The client remembers the `session_id`, which is not a secret.
- **A session** is a row in `device_sessions`: one account on one device. Every request checks that it still exists, so signing a device out takes effect at once. `DELETE /sessions` signs them all out of the account.

When a request answers 401, the client refreshes and tries again. When the refresh answers 401, the device is signed out. A 403 with the code `pin_required` is neither: the device is still signed in, and [the person has to open the account](#several-accounts-and-pins).

Where the installation confirms email addresses, `POST /sign-up` returns `waiting_for_code` instead of `signed_in`, and the account exists only after `POST /sign-up/confirm`. Until then there is no account and no session, so the client keeps the `sign_up_id` of the answer and sends it to continue that sign-up. The email address would not do: several people may be signing up with the same one.

| Table | What it holds |
| --- | --- |
| `accounts` | The full accounts |
| `device_sessions` | Each account signed in on each device, with the hash of its refresh token |
| `pins` | The PIN of an account on one device, as a keyed hash, its wrong tries in a row, and whether it is open. Erased with the session |
| `pending_sign_ups` | Sign-ups that wait for their code. Erased after a day, when somebody else signs up |
| `confirmation_codes` | The last code sent for a sign-up or for an account, as a keyed hash |

### Several accounts and PINs

A device can be signed in to several accounts, each with its own session and cookie. `GET /sessions/on-this-device` lists them by the cookies, for whoever chooses which one to use. Which one is in use is up to the client: the API only sees whose access token comes with each request.

An account can have a PIN on a device. The API enforces it, so the cookie alone does not get past it. See [the decision](decisions/0009-enforce-pins-in-the-api.md).

- **Closed or open.** A session with a PIN is closed until somebody opens it with the PIN or the password, at `POST /sessions/{session_id}/open`. While it is closed, refreshing and every route that asks for the account answer 403, with the code `pin_required`.
- **The key.** Opening gives a `pin_key`, which goes in the body of each refresh. Turning a PIN on and signing in again give one too. The web app keeps it for as long as the tab, so opening Homehood asks for the PIN.
- **An access token belongs to one opening** and ends with it, even with minutes left.
- **Several tabs** share one opening: whoever opens an account that is open already gets the same key. Closing it closes it in all of them.
- **Without use for 5 minutes, it closes.** Requests do not count, because pages make them on their own. The client says that the person is there with `POST /sessions/current/activity`: at most once a minute, and only when they did something since the last time. It should also say so at the end of a minute that had activity, or the account could close up to a minute early.
- **`POST /sessions/{session_id}/close`** closes it at once. The client calls it when another account comes into use, and when the page had no activity for 5 minutes in any tab.
- **5 wrong PINs in a row** make the PIN stop working, with the code `pin_blocked`, until somebody gives the password. Opening, changing and turning off share the count.
- **Changing the PIN or turning it off** takes the current one or the password, even with the account open.
- **Signing in again** on the same device replaces the session, and the PIN moves to the new one, already open. Signing out erases it.

Minor accounts do not exist in the API yet, and neither do their rules: the 5 minutes that a minor account waits after 5 wrong PINs, and the guardian who removes a PIN. They have no password, so nothing takes one in place of their PIN.

## Limits on attempts

`src/modules/rate_limits/` counts attempts in Postgres. See [the decision](decisions/0006-limit-attempts-in-postgres.md). Whoever goes past a limit gets a 429 with the code `too_many_attempts` and a `Retry-After` header, in seconds.

These are technical protections, so they are here and not in the specs. The numbers are in [`auth/passwords/limits.py`](../src/modules/auth/passwords/limits.py) and [`auth/confirmation_codes/limits.py`](../src/modules/auth/confirmation_codes/limits.py). Whoever changes one there changes this table too:

| What | For | In a row | Then one more every |
| --- | --- | --- | --- |
| Failing to sign in, or a wrong password in place of a PIN | One address, from one network | 10 | 5 minutes |
| The same | One address, from anywhere | 100 | 1 minute |
| The same | One network, to any address | 50 | 1 minute |
| Signing up, or asking for a code | One network | 20 | 5 minutes |
| Getting a code by email | One address | 5 | 30 minutes |
| Trying a wrong code | One network | 20 | 5 minutes |

A network is an IPv4 address or an IPv6 /64. An address is an email address, whether it has an account or not. No limit counts by account.

Uses come back one at a time, never all together. Signing in or typing the right code gives its use back, and so does an email that could not be sent, to its address.

### Other limits

These do not count attempts over time, so they do not answer 429:

| What | Limit | What happens after it | In the code |
| --- | --- | --- | --- |
| Wrong tries of one code | 5 | The code stops working, even the right one, and the person asks for another. It answers 400, the same as a wrong code | `MAX_WRONG_TRIES` in [`confirmation_codes/service.py`](../src/modules/auth/confirmation_codes/service.py) |
| Life of a code | 15 minutes | The same. This one is a [rule of the product](../../specs/modules/accounts/rules.md) | `LIFETIME`, in the same file |
| Wrong PINs in a row | 5 | The PIN stops working, even the right one, and the person gives the password. It answers 400 with `pin_blocked`. A [rule of the product](../../specs/modules/accounts/rules.md) | `MAX_WRONG_TRIES` in [`pins/service.py`](../src/modules/auth/pins/service.py) |
| Time without use of an account with a PIN | 5 minutes | It closes, and answers 403 with `pin_required`. A rule of the product too | `IDLE_LIMIT`, in the same file |
| Life of a sign-up without its code | 24 hours | It answers 404, and the person signs up again. It holds a name, an address and the hash of a password, so it is not kept for longer than somebody may need to come back | `LIFETIME` in [`sign_up/service.py`](../src/modules/auth/sign_up/service.py) |
| Length of a password | 8 to 256 characters | It answers 422. The maximum is far beyond any real password: it only keeps somebody from sending megabytes to hash | [`accounts/fields.py`](../src/modules/accounts/fields.py) |
| Length of a name | 1 to 100 characters, in one line | It answers 422. A name goes to lists, notifications and emails | The same file |
| Length of an email address | 254 characters | It answers 422. It is the longest that email itself allows | The same file |
| Passwords hashed at once | 4 in each process | The others wait. Each hash takes 64 MiB of memory | [`core/security/passwords.py`](../src/core/security/passwords.py) |

### Behind a proxy

The API sees the address of whoever connects to it. Behind a reverse proxy, that is the proxy, so everybody shares the limits of one network: one person who fails 50 times stops everybody from signing in. To avoid it, set `FORWARDED_ALLOW_IPS` to the address of the proxy, or to its network, such as `172.18.0.0/16`. The server, uvicorn, then takes the client's address from the `X-Forwarded-For` header, and only on requests from there. Separate several with commas.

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

A test of requests that happen at the same time uses `parallel_client`, which gives each request its own session, really saves, and erases the accounts at the end.

Email is off in the tests. The `inbox` fixture turns it on and keeps what the API sends. The ones for the email client use a fake provider, the ones for the SMTP provider start their own server, and a test of a module replaces `get_email_client` through `app.dependency_overrides`.

The `session` fixture opens a transaction and rolls it back after the test, so tests never see each other's data. A `commit()` in the code under test only releases a savepoint inside that transaction. The `client` fixture gives the API that same session, so a test can prepare data with `session` and read it through HTTP. Tests are async functions, and the whole run shares one event loop.

## Configuration

`src/core/config.py` reads settings from environment variables, or from `api/.env` when it exists. Code reads them through the `settings` object, never from `os.environ`. Tests set `ENVIRONMENT=test`, a secret of their own and the test database in `tests/conftest.py` before anything imports `src`, because settings are read once, at import time.

The `POSTGRES_*` settings say where the database is. Their defaults match the development credentials.

In development, `compose.yaml` passes the containers the values in the root `.env.development`, then the ones in an optional root `.env`. Both win over `api/.env`. See [the root docs](../../docs/monorepo.md#configuration).

The settings of the accounts:

| Setting | Meaning |
| --- | --- |
| `AUTH_SECRET` | Required, with at least 32 characters. Signs the access tokens and protects the codes and the PINs. Generate one with `openssl rand -base64 48`. Changing it signs nobody out, but cancels the codes on their way, and no PIN works anymore: people open their account with the password and choose another |
| `FORWARDED_ALLOW_IPS` | The proxies whose `X-Forwarded-For` header is trusted. Read by uvicorn, not by `config.py`. See [Behind a proxy](#behind-a-proxy) |
| `SESSION_COOKIE_SECURE` | On by default, so browsers send the session cookie only over HTTPS. Turn it off to use http on a home network. Changing it signs every browser out |
| `EMAIL_CONFIRMATION` | Whether signing up asks to confirm the email address. By default, it does when the installation sends email |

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
