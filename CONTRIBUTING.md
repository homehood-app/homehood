# Contributing to Homehood

Thank you for helping build Homehood. This guide covers how to run it on your machine. To understand what Homehood does, start with the [specs](specs/README.md).

## What you need

- [Docker](https://docs.docker.com/get-docker/) with Docker Compose 2.24 or later
- `make`

Everything else (Python, Node, Postgres, uv, pnpm) runs inside the containers, so you do not need to install it.

## Run Homehood

```bash
make up
```

This starts:

- the web app at http://localhost:5173
- the API at http://localhost:8000, with interactive docs at http://localhost:8000/docs
- the database, Postgres, at `localhost:5432`, with its tables up to date
- Mailpit at http://localhost:8025, where you read the emails Homehood sends, such as the code to confirm a new account. None of them leaves your machine

The web app and the API reload when you save a file. Everything runs in the background: follow the logs with `make logs`, or `make logs s=api` for one service, and stop it all with `make down`. If `make up` fails, the logs say why.

If something else on your machine already uses port 5432, choose another port in a `.env` file at the root of the repository:

```bash
POSTGRES_HOST_PORT=5433
```

`MAILPIT_HOST_PORT` does the same for port 8025. The same file can change any value from [.env.development](.env.development), the configuration everybody starts with. See [Configuration](docs/monorepo.md#configuration).

## Find your way around

- [docs/monorepo.md](docs/monorepo.md) explains how the repository is organized and how the tools fit together.
- [api/docs/](api/docs/README.md) and [web/docs/](web/docs/README.md) explain how each codebase is built, and the decisions behind it.

## Check your work

```bash
make check
```

This runs the linters, the type checks and the tests for both the API and the web app, the same checks that run on every pull request. `make format` fixes formatting for you. Run `make help` to see every command.

## Change the API

The web app talks to the API through types generated from the API's OpenAPI document. While `make up` runs, you do not need to do anything: when you save a change to the API's code, `api/openapi.json` and `web/src/api/schema.d.ts` update on their own a moment later. Commit them with your change.

If you changed the API without the stack running, refresh them by hand:

```bash
make api-types
```

## Change the database

Edit the entities of a module, then write a migration from them, read it, and apply it:

```bash
make makemigrations m="create tasks"
make migrate
```

`make downgrade` undoes the last migration, and `make db-shell` opens `psql`. [The API docs](api/docs/architecture.md#migrations) explain each step.

## Add a dependency

Run the package manager inside the container, so the lockfile is updated with the same versions CI uses:

```bash
docker compose run --rm --no-deps api uv add <package>
docker compose run --rm --no-deps web pnpm --filter web add <package>
```

## Pull requests

- Branch from `main` and open a pull request.
- Keep changes to `specs/` and changes to code in separate pull requests.
- Write code, comments and commit messages in English.

## Using an AI coding agent

Agents start at [AGENTS.md](AGENTS.md).
