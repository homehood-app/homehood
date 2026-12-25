---
date: 2026-12-24
status: accepted
---

# 0005. Sign in with access tokens and sessions

## Context

The [accounts rules](../../../specs/modules/accounts/rules.md) say that a device stays signed in until it is signed out, that a person sees their devices and can sign out any of them, and that one device can hold several accounts. A mobile app will come later. Homehood is meant to be self-hosted, often on small machines and without other services around it.

## Decision

- **An access token** (a JWT, signed with HS256) goes with each request and lasts 10 minutes. The client keeps it in memory only.
- **A session** in Postgres is one account signed in on one device. Every request checks that the session exists, so a device that was signed out is refused at once.
- **A refresh token** gets new access tokens. It is random, stored only as a hash, and replaced on every use. On the web it lives in a cookie that is `HttpOnly`, `Secure` and `SameSite=Strict`, one per session. The mobile app will keep it in the phone's secure storage.
- **Passwords** are hashed with Argon2id through argon2-cffi, in at most 4 threads at once, because each hash uses 64 MiB. Signing in takes about as long when the address has no account.
- **PyJWT** reads and writes the tokens, with one algorithm accepted.
- **Confirmation codes** are stored as a hash that needs `AUTH_SECRET`, because anybody could try a million plain hashes. A code stops working after 5 wrong tries.

### When a refresh token is used twice

| The token is | What happens | Why |
| --- | --- | --- |
| The current one | It is replaced | The normal case |
| The previous one, within 30 seconds | A new access token, and the cookie stays | Two tabs refreshed at the same moment |
| The previous one, later | It is replaced again, and stays as the previous one | The device never got the last answer |
| Any other | The session ends | Somebody copied a token |

In the third case the token that was never delivered stops working. If it had been delivered after all, two devices are using the session: the next one to come back is in the fourth case, and the session ends for both.

### Requests from other sites

Only the refresh uses the cookie. `SameSite=Strict` keeps other sites from sending it, and even a page on the same host could only replace the token, without reading the answer. Every other route needs the access token, which a browser never sends on its own. Signing in needs a JSON body, which a form on another site cannot send, and the API allows no other origin through CORS.

## Alternatives considered

- **Only a session cookie, without access tokens:** simpler, and as good on the web, since every request reads the session anyway. The mobile app would need a second way in, and every route would need its own protection from other sites.
- **Only JWTs, without sessions:** nothing to look up, but a device could not be signed out before its token ends, and there would be no list of devices.
- **An external provider** (Keycloak, WorkOS): ready-made and well tested, but it adds a heavy service to every installation, or makes it depend on a company. Minor accounts and PINs would still be ours to build.
- **pwdlib:** a thin layer over argon2-cffi, useful to accept several kinds of hash. We have one, and it is still in beta.

## Consequences

- Every request with an account makes one more query, by primary key.
- A session has no end of its own, but browsers keep a cookie for at most 400 days. A browser that does not open Homehood for that long is signed out, and its session stays in the list of devices.
- The client has to remember the ids of its sessions, because it cannot read the cookies. If it loses them, the person signs in again, and the old session of that account on that device is replaced.
- Signing up says that an address already has an account, as the specs ask, so somebody can find out whether a person uses the installation.
- Signing in, signing up and codes need limits on how often somebody can try. They are in [decision 0006](0006-limit-attempts-in-postgres.md).
- An access token copied from a page works for up to 10 minutes, or until its device is signed out.
