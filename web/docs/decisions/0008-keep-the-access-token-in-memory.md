---
date: 2026-12-24
status: accepted
---

# 0008. Keep the access token in memory

## Context

The API gives a [short access token and a session behind a cookie](../../../api/docs/decisions/0005-sign-in-with-access-tokens-and-sessions.md) that scripts cannot read. The web app decides where the token lives, when to ask for a new one, and what the device remembers. A device will hold several accounts later.

## Decision

- The access token stays in memory. After a reload the app asks for a new one.
- `localStorage` keeps a list of sessions, each with its id and the id of its account, and which one is in use. Neither opens anything without the cookie.
- One place, `src/session/fetch.ts`, sits between the typed client and `fetch`. It adds the token, and when the API refuses it, gets a new one and tries again, once. Requests at the same time share one refresh.
- Only the API ends a session. When it cannot be reached, the request fails and the person stays signed in.
- Signing out also needs the API. If it cannot be reached the app says so and does not pretend, because the cookie would stay on the device.
- Signing out in one tab reaches the others through the `storage` event.

## Alternatives considered

- **Token in `localStorage`:** no refresh after a reload, but any script that gets into the page can take it away and use it elsewhere.
- **One refresh across tabs, with Web Locks:** the API accepts the same refresh twice within a few seconds, so tabs do not need to agree.

## Consequences

- The first request after a reload waits for one more.
- Switching accounts adds a way to change the session in use. What the device stores already fits.
- A person without a connection cannot sign out of a shared device.
