---
date: 2026-12-20
status: accepted
---

# 0002. Develop and run everything in Docker

## Context

The API needs Python and uv, the web app needs Node and pnpm, and the project will add more services, such as a database. Every contributor setting all of that up on their own machine, at the right versions, is slow and drifts over time. Homehood is also meant to be self-hosted, which will need container images anyway.

## Decision

Run the whole development environment with Docker Compose from the start. Each codebase has a `Dockerfile`, and `compose.yaml` at the root runs them with the source mounted and hot reload.

Use a root `Makefile` as the single entry point for commands (`make up`, `make check`, `make format`, `make api-types`). Each target runs the tool inside its container, so Docker and make are the only tools a developer installs.

## Alternatives considered

- **Install the tools on the host:** quicker to start, but every machine ends up with different versions, and contributors need to know both the Python and the Node toolchains.
- **Root scripts in `package.json`, run with pnpm:** would need pnpm on the host and cannot reach the Python tools inside their container.
- **A Nix development shell:** works well for Nix users, but most contributors do not use Nix.

## Consequences

- A new contributor runs `make up` and has everything running.
- Commands are a little slower to start, because each one starts a container.
- Editors that want a local Python or Node for autocompletion need their own setup for now.
- The development Dockerfiles are the starting point for the self-hosting images.
