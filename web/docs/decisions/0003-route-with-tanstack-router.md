---
date: 2026-12-24
status: accepted
---

# 0003. Route with TanStack Router

## Context

The app has pages for people who are signed out, pages for people who are signed in, and addresses that must survive signing in. A link to a page that does not exist, or a missing parameter, should be an error when the app is built rather than in front of a person.

## Decision

Use TanStack Router, with every route written in `src/router.tsx`. Two routes without an address of their own, `guest` and `signed-in`, hold the rule of who may open the pages under them.

## Alternatives considered

- **React Router:** the most used, but its types cover links and search parameters only in its framework mode, which comes with its own build setup.
- **TanStack Router with routes from the file names:** it needs a plugin and a generated file in the repository. With a handful of routes, one file shows them all.

## Consequences

- TypeScript checks links, parameters and search parameters.
- Every page is in one bundle, of about 190 kB compressed. When it grows, load the pages of a module only when they are opened, with `lazyRouteComponent`.
- When `src/router.tsx` gets hard to read, move the routes of each module next to it, or reconsider the file names.
