---
date: 2026-12-20
status: accepted
---

# 0002. Stay on TypeScript 6 for now

## Context

Vite's template starts new projects on TypeScript 7, the native rewrite of the compiler. TypeScript 7 no longer ships the JavaScript compiler API that openapi-typescript uses to build the API types, so generating them fails with it.

## Decision

Use TypeScript 6 in the web app. openapi-typescript declares TypeScript 5 as its peer dependency but works with 6, so `pnpm-workspace.yaml` allows it through an override.

## Alternatives considered

- **TypeScript 7 for type checking, with a TypeScript 6 copy only for openapi-typescript:** both packages publish a `tsc` binary, which makes the setup fragile.
- **Another generator:** the other popular one, @hey-api/openapi-ts, has the same dependency on the compiler API.

## Consequences

- Type checking is slower than with TypeScript 7. At the web app's size it takes a few seconds.
- Move to TypeScript 7 when openapi-typescript supports it, and remove the override in `pnpm-workspace.yaml`.
