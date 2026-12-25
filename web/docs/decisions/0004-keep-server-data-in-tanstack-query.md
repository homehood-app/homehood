---
date: 2026-12-24
status: accepted
---

# 0004. Keep server data in TanStack Query

## Context

Most of what the app shows belongs to the API: it has to be loaded, shared by several components, updated after a change, and refreshed when it gets old.

## Decision

Use TanStack Query for everything that comes from the API, over the typed client in `src/api/client.ts`. Each module keeps its queries and mutations in a `queries.ts`. State that belongs to one component stays in React, and there is no other state library.

Requests are sent even when the browser says it is offline (`networkMode: 'always'`), so the person sees an error they can act on. Failed queries are tried again only when the API could not be reached or had a problem of its own.

## Alternatives considered

- **`openapi-react-query`:** builds the hooks from the API's types. It saves a few lines for each request, but most of ours also change the session or the cached data, and would need a function of their own anyway.
- **Loaders of the router:** they load data well, but have no place for mutations and share less between pages.
- **Redux or Zustand:** they hold state of the app, and leave loading and refreshing to us.

## Consequences

- The cache is emptied when the account in use changes, so nothing of one account shows in another.
- Working without a connection, if it ever comes, starts from the query cache, and `networkMode` has to be revisited.
