# API: Agent Instructions

Read the [root AGENTS.md](../AGENTS.md) first, then [docs/architecture.md](docs/architecture.md) for the structure and where code goes.

## Stack

Python 3.14 and FastAPI, with uv, ruff, ty and pytest. See [the decision](docs/decisions/0001-use-fastapi-with-uv-ruff-ty-and-pytest.md).

## Rules

- `src/` is the application package: import with `from src.<...> import ...`.
- Put central infrastructure in `src/core/`, domain code in `src/modules/<module>/` named after the module in the specs, and clients for outside services in `src/integrations/`. Integrations never import from modules.
- Keep routes thin: the rules go in the module's `service.py`.
- A module uses another module only through that module's service, never through its routes or entities.
- Every route returns a Pydantic model, so the contract is fully typed.
- A route function's name becomes its operation id, so keep route function names unique across the API.
- Raise an `AppError` subclass from `src.core.exceptions` for an error the client should see.
- Read configuration through `settings` from `src.core.config`, never from `os.environ` directly.
- Every route has an end-to-end test in `tests/e2e/`.
