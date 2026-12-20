---
status: draft
updated: 2026-10-06
superseded-by:
---

# Revoke an invitation

As the owner or an organizer, I want to withdraw an invitation so that a link we no longer want used, or that reached the wrong person, cannot bring anybody in.

**Actors:** [Owner](../../../users.md#owner), [Organizer](../../../users.md#organizer)

## Pre-conditions

- An invitation to the household exists in state `Pending`
- The actor is the household's owner or one of its organizers

## Main flow

1. The actor selects the pending invitation.
2. The actor revokes it.
3. The system sets the invitation to `Revoked`.
4. Nobody can use it anymore.

## Alternative flows

### Another organizer created the invitation

1. The actor revokes it anyway. An invitation belongs to the household, not to the person who created it.

## Exception flows

### The invitation is no longer pending

1. The system refuses and says the invitation was already used, revoked or expired.
2. Nothing changes.

### The actor is a plain member

1. The system refuses.
2. Nothing changes.

## Post-conditions

- The invitation is `Revoked` and cannot be used
- Nobody became a member through it
- The household can create a new invitation for the same person later

## Applied business rules

- [The owner and the organizers decide who belongs](../rules.md#the-owner-and-the-organizers-decide-who-belongs): revoking is part of deciding who belongs
