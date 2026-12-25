# Web: Agent Instructions

Read the [root AGENTS.md](../AGENTS.md) first, then [docs/architecture.md](docs/architecture.md) for the structure and how the app talks to the API.

## Stack

React 19 and TypeScript on Vite, with TanStack Router and Query, React Hook Form and zod, Tailwind CSS with shadcn/ui, and i18next. Checked with oxlint, Prettier, Vitest and Testing Library. The reasons are in the [decisions](docs/README.md#decisions). TypeScript stays on 6.x for now: see [why](docs/decisions/0002-stay-on-typescript-6-for-now.md).

## Rules

- Call the API only through `api` from `src/api/client.ts`, inside the `queries.ts` of a subject.
- Divide `src/modules/` by subject, with the names of the API and the file names in [docs/architecture.md](docs/architecture.md#modules-and-subjects) ([decision](docs/decisions/0009-organize-the-modules-by-subject.md)). A module with several subjects holds one folder for each, as `auth` does.
- Never edit `src/api/schema.d.ts` by hand. It is generated from `api/openapi.json`.
- Every text a person reads goes in both `src/i18n/pt.ts` and `src/i18n/en.ts`. The errors of the API come translated, so they have no text here: show them with `ErrorAlert`.
- Use the color names of `src/index.css`, never a color. Check both themes.
- What loads shows a skeleton of its own shape, never a text or a spinner: see [docs/architecture.md](docs/architecture.md#loading).
- Before adding a component to `src/components/ui/`, see if one there fits. Copy from shadcn/ui only what is used, and adapt it to the design system.
- Never store a password, a code or an access token in the browser.
- In tests, open the page with `renderApp` and mock `@/api/client` with `src/test/fake-api.ts`, rather than `fetch`.
- Tests sit next to the file they test, as `*.test.ts` or `*.test.tsx`.
- Adding a dependency that shapes the app is a decision: write it in `docs/decisions/`.
