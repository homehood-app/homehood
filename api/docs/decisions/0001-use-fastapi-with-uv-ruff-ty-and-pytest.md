---
date: 2026-12-20
status: accepted
---

# 0001. Use FastAPI with uv, ruff, ty and pytest

## Context

The API holds the household's data and applies the product's rules. It needs to describe itself as an OpenAPI document, so the clients can be typed from it ([root decision 0004](../../../docs/decisions/0004-keep-the-api-contract-in-a-committed-openapi-document.md)). The code is mostly written by agents, so fast and strict tooling that catches mistakes early matters more than usual.

## Decision

- **Python 3.14 and FastAPI**, with Pydantic models for every request and response, and pydantic-settings for configuration.
- **uv** for the Python version, dependencies and the lockfile.
- **ruff** for linting and formatting.
- **ty** for type checking. It reached its first stable version in December 2026.
- **pytest** for tests, with FastAPI's `TestClient`.

## Alternatives considered

- **mypy or Pyright instead of ty:** both are mature, but ty is much faster and comes from the same team as uv and ruff, so the three share conventions and configuration.
- **pip or Poetry instead of uv:** slower, and uv also manages the Python version.
- **Django or Litestar instead of FastAPI:** Django brings much the API does not need. Litestar is close to FastAPI, but FastAPI has the larger ecosystem and is what the team already knows.

## Consequences

- The OpenAPI document comes for free from the routes and their models.
- `make check` runs lint, types and tests in seconds.
- ty is young: if it misses a class of errors that matters, revisit with Pyright.
