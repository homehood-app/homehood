---
date: 2026-12-20
status: accepted
---

# 0004. Keep the API contract in a committed OpenAPI document

## Context

The web app, and later the mobile app, call the API. If their idea of the API's routes and models drifts from the real API, the bug shows up only when the app runs. FastAPI already describes the whole API as an OpenAPI document.

## Decision

Export the API's OpenAPI document to `api/openapi.json` and commit it. Generate the web app's API types from that file with openapi-typescript into `web/src/api/schema.d.ts`, also committed, and call the API only through an openapi-fetch client typed by them.

Keep both files up to date automatically while `make up` runs: the `api-contract` service rewrites `openapi.json` when the API's code changes, and a Vite plugin regenerates the types when `openapi.json` changes. CI fails when either file is out of date.

## Alternatives considered

- **Generate the types from the running API:** needs the API running to build or check the web app, and the contract does not show up in pull requests.
- **Write the client types by hand:** they drift from the API.
- **A generator that writes a full client (functions per operation):** more generated code to review, for little gain over a typed `fetch`.

## Consequences

- A breaking change to the API is a type error in the web app, in the same pull request.
- Reviewers see the contract change as a diff of `openapi.json`.
- Changing the API without `make up` running needs `make api-types` before committing. CI catches it if forgotten.
