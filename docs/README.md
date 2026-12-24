# Homehood Docs

This folder documents how the Homehood code is built: the architecture, how the pieces work together, and why things are the way they are.

## Specs, docs and agent instructions

The repository has three kinds of writing, each with its own job:

| Where | What it answers | Changes when |
| --- | --- | --- |
| [`specs/`](../specs/README.md) | What Homehood does, for whom, and its rules | The product changes |
| `docs/`, `api/docs/`, `web/docs/` | How the code is built and why | The code's design changes |
| `AGENTS.md` files | What an agent must do and never do while working here | The way we work changes |

The test for the specs is that they survive a full rewrite of the app. The docs are the opposite: they describe one implementation and change with it.

## Where each doc lives

- **Here, at the root:** anything about the repository as a whole: the monorepo, the development environment, CI, and how the codebases talk to each other.
- **[`api/docs/`](../api/docs/README.md):** the API's architecture and decisions.
- **[`web/docs/`](../web/docs/README.md):** the web app's architecture and decisions.

## What is here

- [monorepo.md](monorepo.md): how the repository is organized and how the tooling fits together
- [decisions/](decisions/): the decisions about the repository as a whole

### Decisions about the repository

- [0001. Use a monorepo](decisions/0001-use-a-monorepo.md)
- [0002. Develop and run everything in Docker](decisions/0002-develop-and-run-everything-in-docker.md)
- [0003. Use pnpm workspaces for JavaScript](decisions/0003-use-pnpm-workspaces-for-javascript.md)
- [0004. Keep the API contract in a committed OpenAPI document](decisions/0004-keep-the-api-contract-in-a-committed-openapi-document.md)
- [0005. Keep code docs apart from the specs](decisions/0005-keep-code-docs-apart-from-the-specs.md)
- [0006. Keep the development configuration in .env.development](decisions/0006-keep-the-development-configuration-in-env-development.md)

## Decisions

Each folder of docs keeps its decisions in a `decisions/` folder, one file per decision, numbered in the order they were made: `0001-use-a-monorepo.md`. Copy [templates/decision.md](templates/decision.md) to write a new one.

A decision is never edited to say something else. When it changes, write a new decision, set the old one's `status` to `superseded`, and link the new one from it.

| `status` | Meaning |
| --- | --- |
| `proposed` | Written, not agreed yet |
| `accepted` | Agreed and in effect |
| `superseded` | Replaced by a later decision |

## Writing conventions

The same as the specs: kebab-case file names, ISO dates, relative Markdown links, English.
