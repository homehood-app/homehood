---
date: 2026-12-25
status: accepted
---

# 0009. Enforce PINs in the API

## Context

A family shares devices, and the [accounts rules](../../../specs/modules/accounts/rules.md) let each account have a PIN of 4 digits on each one. The app asks for it when somebody switches to the account, when Homehood is opened, and after 5 minutes without use. After 5 wrong PINs in a row, only the password works.

The device stays signed in all that time, so its browser holds the cookie that gives access tokens. Whoever has the device in their hands can read that cookie and call the API without the app.

## Decision

- **The API closes the session.** A session with a PIN gives no access token, and accepts none, until somebody opens it with the PIN or the password. It answers 403 with the code `pin_required`, and not 401, because the device is still signed in.
- **Opening gives a key**, which the client sends to refresh. The web app keeps it in `sessionStorage`: it survives a reload and goes away with the tab.
- **The key is not stored.** Each opening has a random id, in the database and in the access tokens it gives. The key is a hash of that id made with `AUTH_SECRET`, so neither the database nor an access token gives it away. Opening again what is open gives the same key, so several tabs can use the account.
- **The client says when the person is active.** Requests do not keep an account open, because the page makes them on its own. The API counts the 5 minutes from the last time the client said it.
- **The PIN is a row of its own**, `pins`, with one session. Its hash is made with `AUTH_SECRET` and the id of that row, and not the one of the session, so it can move when signing in again replaces the session. It counts its own wrong tries, with the session locked, so tries at the same moment are counted one by one.
- **The password has the limits of [signing in](0006-limit-attempts-in-postgres.md)**, and shares their counts.
- **Changing the PIN or turning it off takes the current one, or the password**, even with the account open: somebody who finds it open cannot leave it without protection.

### Requests from other sites

[Decision 0005](0005-sign-in-with-access-tokens-and-sessions.md) says that only the refresh uses the cookie. Now opening, closing and listing the accounts of the device use it too. The same protections hold: `SameSite=Strict` keeps other sites from sending it, opening needs a JSON body, and no other origin can read an answer. The most that a page on the same host could do is close an account.

## Alternatives considered

- **Only in the browser:** the app would hide the account behind a screen. Simple, but the cookie would still open the account, and reloading the page with the developer tools open would be enough to get around it.
- **A session cookie for the key**, which the browser erases when it closes: scripts could not read it. But browsers bring these cookies back when they restore the last session, phones rarely close the browser at all, and the cookie would be good for every new tab.
- **A random key for each opening, stored as a hash:** the usual way to keep a token. With one for each session, opening the account in a second tab would close it in the first. With several, there would be another table to keep and to clean.
- **Every request counts as use:** nothing to report, but a page left open on the kitchen table would never close.
- **Ending the session, and signing in with the PIN:** the specs say that a PIN never signs a device in, and the device would leave the list of the account's devices.

## Consequences

- Reading the PIN is one more join in the query that every request already makes.
- A copied key is good only together with the cookie, and until the account closes.
- A script running in the page could read the key. It could also use the account while it is open, with or without a PIN.
- A PIN does not protect from somebody who can change the page or the browser: they could wait for the person to type it.
- Whoever holds the device can make the PIN stop working with 5 wrong tries. The holder needs the password then.
- Changing `AUTH_SECRET` makes every PIN stop working. The password still opens the account, and the person chooses another PIN.
- When minor accounts come, they need another answer to 5 wrong PINs, because they have no password.
