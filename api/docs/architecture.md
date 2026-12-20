# API Architecture

## Folder structure

```
api/
├── src/                   # the application package: imports start with `src.`
│   ├── main.py            # create_app(): builds the FastAPI app and includes every router
│   ├── core/              # what the whole application relies on
│   │   ├── config.py      # settings
│   │   ├── logging.py     # logging setup
│   │   └── exceptions.py  # AppError and the error handlers
│   ├── modules/           # the domain, one package per module
│   │   └── health/
│   └── integrations/      # clients for outside services, one package each
├── tests/
│   ├── conftest.py        # sets ENVIRONMENT=test and provides the `client` fixture
│   ├── e2e/               # tests through HTTP
│   └── unit/              # tests of one function or class
├── scripts/
│   └── export_openapi.py  # writes openapi.json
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
| `entities.py` | Database models, once there is a database |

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

To return an error, raise a subclass of `AppError` from `src.core.exceptions` (`BadRequestError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`), or add a new subclass there with its own `status_code` and `code`.

## Configuration

`src/core/config.py` reads settings from environment variables, or from `api/.env` when it exists. Code reads them through the `settings` object, never from `os.environ`. Tests set `ENVIRONMENT=test` in `tests/conftest.py` before anything imports `src`, because settings are read once, at import time.

## The contract

FastAPI generates the OpenAPI document from the routes and their models. Each operation's id is the route function's name (set in `create_app()`), so route function names must be unique across the API. `scripts/export_openapi.py` writes the document to `openapi.json`, which the web app turns into its API types. See [the root docs](../../docs/monorepo.md#the-api-contract) for the whole flow.
