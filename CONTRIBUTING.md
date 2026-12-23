# Contributing to Homehood

Thank you for helping build Homehood. This guide covers how to run it on your machine. To understand what Homehood does, start with the [specs](specs/README.md).

## What you need

- [Docker](https://docs.docker.com/get-docker/) with Docker Compose
- `make`

Everything else (Python, Node, uv, pnpm) runs inside the containers, so you do not need to install it.

## Run Homehood

```bash
make up
```

This starts:

- the web app at http://localhost:5173
- the API at http://localhost:8000, with interactive docs at http://localhost:8000/docs

Both reload when you save a file. Stop them with `Ctrl+C`, or `make down`.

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

## Add a dependency

Run the package manager inside the container, so the lockfile is updated with the same versions CI uses:

```bash
docker compose run --rm api uv add <package>
docker compose run --rm --no-deps web pnpm --filter web add <package>
```

## Pull requests

- Branch from `main` and open a pull request.
- Keep changes to `specs/` and changes to code in separate pull requests.
- Write code, comments and commit messages in English.

## Using an AI coding agent

Agents start at [AGENTS.md](AGENTS.md).
