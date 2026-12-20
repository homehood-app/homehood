---
status: draft
updated: 2026-12-19
superseded-by:
---

# Make a minor account a full account

As the guardian of a minor account, I want it to become a full account so that the child holds their own account and keeps everything they did.

**Actors:** [Guardian](../../../users.md#guardian)

## Pre-conditions

- The minor account exists
- The actor is its guardian
- No request to make it a full account is already waiting

## Main flow

1. The guardian asks for the account to become a full account.
2. The system warns that this cannot be undone once the child finishes it, and that the guardian will decide nothing about the account afterwards.
3. The guardian confirms.
4. The system records the request. The account is still a minor account, with the same guardian.
5. The child is told, on their connected devices, that they can finish it. See [Finish becoming a full account](06-finish-becoming-a-full-account.md).

## Alternative flows

### The guardian changes their mind

1. The guardian withdraws the request while the child has not finished it.
2. The account stays a minor account, and nothing else changes.

### The child does not finish it

1. The account stays a minor account, with the same guardian, for as long as the child does not finish it.
2. Nothing else changes in the meantime. The child's work goes on exactly as before.

### The child belongs to several households, or to none

1. Nothing is different. No household is asked about any of it.

## Exception flows

### The actor is not the guardian

1. The system refuses. Only the guardian decides this, and nobody else can ask for it: not an owner, not an organizer, not the child.
2. Nothing changes.

### The account is already a full account

1. The system refuses. There is nothing to change, and a full account never becomes a minor account.
2. Nothing changes.

## Post-conditions

- A request to make the account a full account is waiting for the child
- The account is still a minor account, with the same guardian, until the child finishes it

## Applied business rules

- [A minor account becomes a full account once](../rules.md#a-minor-account-becomes-a-full-account-once): the guardian decides, and the child finishes
