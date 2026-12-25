# The Monorepo

Homehood keeps all of its code in one repository. This page explains how it is organized, what goes where, and how the tooling fits together. The reasons behind each choice are in [decisions/](decisions/).

## Layout

```
homehood/
├── specs/                # the product specification
├── docs/                 # docs about the repository as a whole (this folder)
├── api/                  # the server: Python, FastAPI, uv
│   └── docs/
├── web/                  # the web app: TypeScript, React, Vite, pnpm
│   └── docs/
├── docker/               # files the containers in compose.yaml need
├── compose.yaml          # the development environment
├── .env.development      # its configuration
├── Makefile              # the entry point for every command
├── package.json          # the root of the pnpm workspace
├── pnpm-workspace.yaml
└── .github/              # CI workflows and Dependabot
```

A mobile app will join as `app/`. Code that the web app and the mobile app share, such as the API client, will move to `packages/`.

## What goes where

| You are adding | It goes in |
| --- | --- |
| A product rule or use case | `specs/` (in its own pull request) |
| An API route, service or model | `api/src/modules/<module>/` |
| A change to the database's tables | `api/migrations/versions/` (see [the API docs](../api/docs/architecture.md#migrations)) |
| Something the whole API relies on (configuration, database, logging) | `api/src/core/` |
| A client for an outside service | `api/src/integrations/` |
| A screen or component | `web/src/` |
| A doc about one codebase | that codebase's `docs/` |
| A doc about the repository, the tooling or how the codebases connect | `docs/` |
| A tool or command everyone runs | `Makefile` |

## Each codebase stands on its own

The API and the web app share no code and no dependencies. Each has its own package manager and lockfile (`uv.lock` for the API, the root `pnpm-lock.yaml` for the JavaScript workspace), its own linters, its own tests and its own Dockerfile. Changing one never forces a change in the other, except through the API contract.

## The development environment

Everything runs in Docker, described in `compose.yaml`. The only tools a developer needs on their machine are Docker and make.

| Service | What it does |
| --- | --- |
| `db` | Runs Postgres on port 5432, or on `POSTGRES_HOST_PORT` |
| `migrate` | Applies the pending database migrations, then exits |
| `api` | Runs the API with hot reload on port 8000, once `migrate` is done |
| `mailpit` | Catches the emails the API sends and shows them on port 8025, or on `MAILPIT_HOST_PORT` |
| `api-contract` | Rewrites `api/openapi.json` whenever the API's code changes. It does not need the database |
| `web` | Runs the Vite dev server on port 5173, forwarding `/api` to the `api` service |

`make up` starts everything in the background and returns once it is running, or fails if a service does not start. `make logs` follows the logs of every service, or of one with `make logs s=api`, and `make down` stops everything.

The source code is mounted into the containers, so edits on the host apply at once. Dependencies live in Docker volumes (the API's virtual environment in `/opt/venv`, the web app's `node_modules`), so they never mix with the host. Both services install missing dependencies when they start, so a lockfile change from a `git pull` is picked up on the next `make up`.

The database's data lives in the `postgres-data` volume, so it survives `make down`. When the volume is created, `docker/postgres/init/` adds a second database, `homehood_test`, that only the tests use.

The API sends its email to `mailpit`, which keeps it until `make down`.

The `Makefile` wraps every command in `docker compose run`, so `make check` runs the same tools, at the same versions, on every machine. Only the commands that need the database start it: `make test`, `make db-shell` and the migration commands. Run `make help` for the list.

### Configuration

`.env.development` holds the values the containers use, such as the database credentials, the mail server and the secret that signs the access tokens. That secret is public, so never use it anywhere people have real accounts. It is committed and ready to use, so there is nothing to configure.

To change something on your machine only, create a `.env` file at the root with just the values that differ. Git ignores it, and its values win. For example:

- `POSTGRES_HOST_PORT` and `MAILPIT_HOST_PORT` change the ports on your machine. They are not in `.env.development`: Compose needs them before it creates the containers, so their defaults are in `compose.yaml`.
- An empty `EMAIL_PROVIDER=` runs the API without email. For a real mail server, set `SMTP_PORT` and `SMTP_SECURITY` along with `SMTP_HOST`, because the development values are Mailpit's. [The API docs](../api/docs/architecture.md#configuration) list every email setting.
- `EMAIL_CONFIRMATION=false` creates accounts without asking for the code sent by email.
- `POSTGRES_USER`, `POSTGRES_PASSWORD` and `POSTGRES_DB` only apply when the database's volume is created.

Variables set in the shell change the ports, but not the values inside the containers: use `.env` for those. The optional `.env` needs Docker Compose 2.24 or later. The reasons are in [decision 0006](decisions/0006-keep-the-development-configuration-in-env-development.md).

## The API contract

The API and the web app agree on one contract: the API's OpenAPI document.

```
api/src/  ──(api-contract service)──▶  api/openapi.json  ──(Vite plugin)──▶  web/src/api/schema.d.ts
```

1. FastAPI describes every route and model in an OpenAPI document. The `api-contract` service watches `api/src/` and writes that document to `api/openapi.json` whenever it changes.
2. A plugin in `web/vite.config.ts` watches `api/openapi.json` and regenerates the TypeScript types in `web/src/api/schema.d.ts` with openapi-typescript.
3. The web app calls the API only through a client typed by those types, so a breaking change to the API shows up as a type error in the web app.

Both generated files are committed, so a pull request shows exactly how the contract changed. Outside `make up`, `make api-types` regenerates them by hand.

## CI

Each codebase has its own workflow in `.github/workflows/`, and each runs only when its files change:

| Workflow | Runs when these change | Checks |
| --- | --- | --- |
| `api.yml` | `api/` | formatting, lint, translations, types, tests, `openapi.json` is up to date |
| `web.yml` | `web/`, `api/openapi.json`, the pnpm workspace files | formatting, lint, types, tests, build, API types are up to date |
| `docker.yml` | the Dockerfiles, `compose.yaml` | the development images build |

`web.yml` also runs when `api/openapi.json` changes, so a change to the contract is checked against the web app in the same pull request.

CI installs the tools directly instead of using Docker, because that is faster on GitHub's runners. The API's tests run against a Postgres service with the same major version as `compose.yaml`. The versions of the tools are the same ones the containers use, pinned in `api/.python-version`, `api/uv.lock`, the root `package.json` and `pnpm-lock.yaml`.

Dependabot opens one grouped pull request a week per ecosystem: Python, JavaScript, Docker images, the images in `compose.yaml` and GitHub Actions. It only proposes minor and patch versions. Upgrade a major version by hand, in its own pull request. For Postgres, change the service in `api.yml` together with `compose.yaml`.
