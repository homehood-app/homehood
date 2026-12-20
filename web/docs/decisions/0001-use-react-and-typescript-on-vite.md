---
date: 2026-12-20
status: accepted
---

# 0001. Use React and TypeScript on Vite

## Context

The web app is the first client of the API, and a React Native mobile app will follow. The two should share a language, a way of building screens and, where possible, code such as the API client.

## Decision

- **React and TypeScript**, built with **Vite**, started from Vite's `react-ts` template.
- **oxlint** for linting, as the template ships it, and **Prettier** for formatting.
- **Vitest** and **Testing Library** for tests.
- **openapi-fetch** for calls to the API, typed by openapi-typescript ([root decision 0004](../../../docs/decisions/0004-keep-the-api-contract-in-a-committed-openapi-document.md)).

## Alternatives considered

- **Next.js or another full-stack framework:** the API is a separate Python service, so server rendering and server routes would add weight without a use. A single-page app is enough for a signed-in household app.
- **ESLint instead of oxlint:** more plugins, but slower, and Vite's template moved to oxlint.
- **Biome for both linting and formatting:** fewer tools, but its formatter differs from Prettier in small ways that the rest of the ecosystem expects.

## Consequences

- The web app and the mobile app share React and TypeScript, so the API client and other logic can move to a shared package.
- Vite gives fast reloads in development and Vitest reuses its configuration.
