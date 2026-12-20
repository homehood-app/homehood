---
date: 2026-12-20
status: accepted
---

# 0001. Use a monorepo

## Context

Homehood has a product specification, an API and a web app, and a mobile app will follow. The API and the clients change together often: most features touch the API and at least one client. The specs already live in this repository, and agents write the code from them, so having the specs and the code side by side helps them.

## Decision

Keep the specs, the API, the web app and, later, the mobile app in one repository, each in its own top-level folder. Each codebase keeps its own dependencies and tools, and they talk to each other only through the API contract ([0004](0004-keep-the-api-contract-in-a-committed-openapi-document.md)).

Do not add a monorepo build system such as Turborepo or Nx for now.

## Alternatives considered

- **One repository per codebase:** a feature that changes the API and the web app would need two pull requests that must land in order, and the contract would have to be published as a package between them.
- **Turborepo or Nx:** their main gains are caching builds and running tasks across many JavaScript packages in order. With one JavaScript package and one Python project, that cost more setup than it saves.

## Consequences

- A change to the API and its clients lands in one pull request, and CI checks them together.
- The specs and the code that follows them are always in the same commit.
- CI needs path filters, so each workflow only runs when its codebase changes.
- Revisit Turborepo or Nx when the mobile app and shared packages make the JavaScript side larger.
