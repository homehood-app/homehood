---
date: 2026-12-25
status: accepted
---

# 0010. Keep the key of a PIN in the tab

## Context

An account can have a PIN on a device, and [the API enforces it](../../../api/docs/decisions/0009-enforce-pins-in-the-api.md). Opening the account gives a key, and refreshing needs it. The app asks for the PIN when somebody switches to the account, when Homehood is opened, and after 5 minutes without use.

A person has several tabs open, and expects them to be one app: typing the PIN in one is enough, and using one keeps the others open.

## Decision

- **The key is in `sessionStorage`.** A reload keeps it, and closing the tab erases it. It is never in `localStorage`, where it would stay after the browser closes and the PIN would protect nothing.
- **A new tab asks the others for the key**, through a `BroadcastChannel`, which reaches only the open tabs of the same address. It waits 150 ms. When none has the account open, it asks for the PIN.
- **The time of the last use is in `localStorage`**, shared by every tab. It says nothing about the person. Each tab checks it at least every 10 seconds, when it becomes visible, and before it counts a new use, because timers stop while the computer sleeps.
- **The app tells the API about the use** at most once a minute, and at the end of a minute that had some. Both count the 5 minutes, so the account closes even if the page is not there to do it.
- **Which accounts have a PIN is in `localStorage`** too, beside the sessions, so the page that asks for it opens with no request before it. The API has the last word. The accounts that refused the recommendation of a PIN are there as well, by id, and stay after signing out.

## Alternatives considered

- **The key only in memory:** the same safety against scripts, which can use the account while it is open anyway, but every reload would ask for the PIN.
- **A `SharedWorker` that holds the key:** one place for all tabs, but not every phone browser has it, and it goes away when the only page reloads.
- **The `storage` event to pass the key between tabs:** it works in older browsers, but writes the key in `localStorage`, even if for a moment.
- **Counting the time in each tab:** simpler, but a tab left aside would close the account in the hands of who is using another.

## Consequences

- Duplicating a tab copies its `sessionStorage`, and restoring a closed one can bring it back. The key is still good only until the account closes, 5 minutes after the last use.
- Any script that runs on the page could ask for the key. It could also use the account while it is open.
- In a browser without `BroadcastChannel`, each tab asks for the PIN.
