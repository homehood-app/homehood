---
status: draft
updated: 2026-10-07
superseded-by:
---

# Transfer ownership

As the owner, I want to hand the household to another member so that somebody else holds it.

**Actors:** [Owner](../../../users.md#owner)

## Pre-conditions

- The household exists and has at least two members, of which at least one is not a minor
- The actor is its owner

## Main flow

1. The owner selects the member who will take the household.
2. The system warns that the change cannot be undone by the current owner alone.
3. The owner confirms.
4. The system makes the chosen member the owner.
5. The system makes the previous owner an organizer.

## Alternative flows

### The previous owner wants to leave as well

1. They leave the household afterwards. See [Leave a household](10-leave-a-household.md).

## Exception flows

### The household has only one member

1. The system refuses and says there is nobody to hand it to.
2. Nothing changes.

### Every other member is a minor

1. The system refuses for the same reason. A household of one parent and two children has nobody to hand the household to.
2. Nothing changes. The owner invites somebody with a full account first, or deletes the household. See [Delete a household](11-delete-a-household.md).

### The actor is not the owner

1. The system refuses.
2. Nothing changes.

### The chosen member is a minor

1. The system refuses and says a minor cannot hold the household.
2. Nothing changes. The owner cannot make that member eligible: only the child's guardian can, by making the account a full account. See [Make a minor account a full account](../../accounts/use-cases/05-make-a-minor-account-a-full-account.md). The member then keeps this membership and can receive the household like anybody else.

## Post-conditions

- The chosen member is the owner
- The previous owner is an organizer, and still a member
- The household has exactly one owner
- No task changed its requester or its executor
- Every member sees who the new owner is. Nobody but the owner can start this: a member can receive the household but cannot ask for it

## Applied business rules

- [Only the owner changes the household itself](../rules.md#only-the-owner-changes-the-household-itself): handing the household on is the owner's alone
- [A household has exactly one owner, always](../rules.md#a-household-has-exactly-one-owner-always): the household is never without an owner, not even for a moment
- [A minor is a member and stays a member](../rules.md#a-minor-is-a-member-and-stays-a-member): a minor cannot hold the owner role, so a minor is never the one chosen
