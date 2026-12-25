---
date: 2026-12-24
status: accepted
---

# 0006. Limit attempts in Postgres

## Context

Without limits, somebody can guess passwords and confirmation codes all day, fill an inbox with codes, or keep a small machine busy hashing passwords. Homehood is self-hosted, often on one small machine, where every service added is one more to run. A limit must also not become a way to keep a person out of their own account.

## Decision

- **Count in Postgres**, in one table with one row for each limit in use. Taking a use is a single `INSERT ... ON CONFLICT DO UPDATE`, so simultaneous requests are counted one by one.
- **Uses come back one at a time.** A limit allows some attempts in a row, and then one more every so often. Whoever runs out waits for one use, at most 30 minutes, and never for a whole window to end.
- **Several limits at once.** Signing in is limited by address and network together, by address alone, and by network alone. The numbers are in [architecture.md](../architecture.md#limits-on-attempts).
- **Only failures count** where success proves something: a right password or a right code gives the use back. An email that could not be sent does not count for its address.
- **Keys are keyed hashes** made with `AUTH_SECRET`, so the table shows no email or network address.
- **Uvicorn finds the client's address**, through its own `FORWARDED_ALLOW_IPS`. By default it trusts only a proxy on the same machine.
- **Finished rows are erased** by the next requests that use a limit, a few at a time.

### Keeping somebody out on purpose

The limit a person can reach is for their address and their network together, so failing from somewhere else does not touch it. The limit for an address from anywhere is ten times looser. To use it up, somebody needs at least 10 networks, and then has to keep trying from several. Devices already signed in keep working even then.

## Alternatives considered

- **Redis:** the usual choice, and faster. It is one more service for every installation, and these routes already spend much more time on a password hash or an email than on one more query.
- **Memory of the process:** nothing to store, but a restart erases the counts, and two processes would each have their own.
- **Limits in the reverse proxy:** good in addition, but not every installation has one, and a proxy does not know the email address being tried.
- **A library such as slowapi:** it counts by route and network, and has no storage in Postgres. The part we need is one query.
- **Locking the account after some failures:** simple, but anybody could then lock anybody out.
- **Counting in fixed windows:** simpler to explain, but a person who ran out could wait for the whole window, and twice the limit fits around the moment a window ends.

## Consequences

- Several processes of the API, on one machine or on many, share the same counts, and restarting them erases nothing.
- Signing in, signing up and codes make a few more queries.
- A proxy that is not in `FORWARDED_ALLOW_IPS` makes everybody share the limits of one network. The API warns about it in the log.
- People behind one address, such as a school, share the limits of one network. Only failures count when signing in, so it takes many mistakes to notice.
- Changing `AUTH_SECRET` starts every count again.
- The other routes have no limits. Refreshing needs a random token that cannot be guessed.
