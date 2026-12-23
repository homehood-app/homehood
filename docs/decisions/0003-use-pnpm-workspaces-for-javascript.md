---
date: 2026-12-20
status: accepted
---

# 0003. Use pnpm workspaces for JavaScript

## Context

The web app is the first JavaScript package, and the mobile app will follow. The two will share code, at least the API client, so the repository needs a JavaScript workspace. The candidates were npm, pnpm and Bun.

## Decision

Use pnpm workspaces, with the workspace root at the repository root. The pnpm version is pinned in `packageManager` in the root `package.json`.

## Alternatives considered

- **npm workspaces:** work, but npm hoists every dependency into one shared `node_modules`, so a package can import a library it never declared and only break later. npm also has no catalogs for sharing one version of a library across packages.
- **Bun:** the fastest installs and it supports workspaces and catalogs, but compatibility with React Native and some tooling still has rough edges, and speed matters little at this repository's size.

## Consequences

- Each package can import only the dependencies it declares.
- Catalogs can pin one version of React for the web app and the mobile app when the mobile app arrives.
- `pnpm --filter` runs a command in one package or in the packages that depend on it.
