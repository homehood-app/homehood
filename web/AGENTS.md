# Web: Agent Instructions

Read the [root AGENTS.md](../AGENTS.md) first, then [docs/architecture.md](docs/architecture.md) for the structure and how the app talks to the API.

## Stack

React 19 and TypeScript on Vite, with oxlint, Prettier, Vitest and Testing Library. See [the decision](docs/decisions/0001-use-react-and-typescript-on-vite.md). TypeScript stays on 6.x for now: see [why](docs/decisions/0002-stay-on-typescript-6-for-now.md).

## Rules

- Call the API only through `api` from `src/api/client.ts`.
- Never edit `src/api/schema.d.ts` by hand. It is generated from `api/openapi.json`.
- In tests, mock `./api/client` rather than `fetch`.
- Tests sit next to the file they test, as `*.test.tsx`.
- Adding a router, a state library or another dependency that shapes the app is a decision: write it in `docs/decisions/`.
