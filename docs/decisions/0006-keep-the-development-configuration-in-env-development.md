---
date: 2026-12-24
status: accepted
---

# 0006. Keep the development configuration in .env.development

## Context

The development values, such as the database credentials and the mail server, were written inside `compose.yaml`, each with a fallback like `${POSTGRES_USER:-homehood}`. With the email settings the list grew, and the values were hard to find among the services. `make up` must keep working on a fresh clone with nothing to configure.

## Decision

- **`.env.development`** at the root holds the values the containers use in development. It is committed, and holds no real secret.
- **`.env`** at the root is optional and ignored by Git. It holds only what a person wants to change, and its values win.
- `compose.yaml` loads both with `env_file`. Only the ports published on the host stay in it, as `${POSTGRES_HOST_PORT:-5432}`, because Compose needs them before it creates the containers.

## Alternatives considered

- **Values inside `compose.yaml`:** a single file, but it mixes what runs with how it is configured, and every value needs a fallback to be changeable.
- **`.env.example` that everybody copies:** a common convention, but nothing works until it is copied, and the copies fall behind when a variable is added. It suits a production installation better, where the values have to be chosen.
- **`.env.development.local` for personal changes:** Compose reads only `.env` on its own for the ports in `compose.yaml`, so people would need two files, or a flag on every command.

## Consequences

- Adding a setting for development means adding it to `.env.development`, and everybody gets it on the next `git pull`.
- A variable set in the shell no longer changes a value inside a container. It still changes the ports.
- Every service that loads the files gets all the values, including the ones it does not use.
- It needs Docker Compose 2.24 or later, the first version with optional env files.
- CI does not use these files: `api.yml` sets up its own database, with the defaults in `api/src/core/config.py`.
