# Homehood: Agent Instructions

Read this file before you change anything in this repository.

## What this repository is

A monorepo with everything that makes up Homehood:

| Folder | What it holds | Instructions |
| --- | --- | --- |
| `specs/` | The product specification: what Homehood does and the rules behind it | [specs/AGENTS.md](specs/AGENTS.md) |
| `docs/` | How the repository is built: the monorepo, the tooling, CI | [docs/README.md](docs/README.md) |
| `api/` | The server: FastAPI on Python, managed with uv | [api/AGENTS.md](api/AGENTS.md) |
| `web/` | The web app: React and TypeScript on Vite, managed with pnpm | [web/AGENTS.md](web/AGENTS.md) |

Read [docs/monorepo.md](docs/monorepo.md) to understand how the pieces fit together.

## Specs come first

The specs are the source of truth for product behavior. Before you build a feature, read [specs/AGENTS.md](specs/AGENTS.md) and the module the work belongs to. If the work needs a product rule the specs do not have, stop and ask. Never edit `specs/` to match the code.

## Docs follow the code

The specs say what the product does; the docs say how the code does it. Root `docs/` covers the repository as a whole, and `api/docs/` and `web/docs/` cover each codebase.

- Read the docs of the codebase you are about to change.
- When a change alters the architecture, the folder structure or how something works, update the docs in the same pull request.
- When you make a choice someone could reasonably have made differently (a library, a pattern, a structure), write a decision from [docs/templates/decision.md](docs/templates/decision.md) in the `decisions/` folder it belongs to, and list it in that folder's `README.md`. Never rewrite an accepted decision: supersede it with a new one.

## Running things

Everything runs in Docker through `make`, so the only tools needed on the host are Docker and make. Run `make help` for the full list.

- `make up` starts the database, the API (http://localhost:8000) and the web app (http://localhost:5173) with hot reload, and Mailpit (http://localhost:8025), which shows the emails the API sends. It runs in the background: `make logs` follows the logs and `make down` stops everything.
- `make check` runs every check CI runs. Run it before you call any work done.
- `make format` fixes formatting.
- `make api-types` refreshes the API contract by hand.
- `make makemigrations m="..."` writes a database migration, and `make migrate` applies it.

To run another command, use the service's container: `docker compose run --rm --no-deps api uv run <command>` or `docker compose run --rm --no-deps web pnpm --filter web <command>`. Add dependencies the same way (`uv add`, `pnpm --filter web add`), so the lockfiles stay in sync.

## The API contract

`api/openapi.json` and the web app's types in `web/src/api/schema.d.ts` are generated, and both are committed. While `make up` runs they update on their own when the API's code changes; otherwise run `make api-types`. Commit both with the change that caused them. CI fails when either is out of date. See [docs/monorepo.md](docs/monorepo.md#the-api-contract).

## Conventions

- Everything in the repository is in English: code, comments, docs, commit messages.
- Use the words from [specs/domain.md](specs/domain.md) in code too. Do not invent synonyms.
- Branch from `main` and open a pull request. Never commit to `main` directly.
- A pull request never changes `specs/` and code together.
