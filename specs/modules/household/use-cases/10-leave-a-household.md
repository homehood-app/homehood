---
status: draft
updated: 2026-10-07
superseded-by:
---

# Leave a household

As a member, I want to take myself out of a household so that I am not in a home I no longer share.

**Actors:** [Member](../../../users.md#member), [Organizer](../../../users.md#organizer), [Owner](../../../users.md#owner)

## Pre-conditions

- The actor is a member of the household
- The actor is not its owner
- The actor is not a minor

## Main flow

1. The member asks to leave.
2. The system shows how many active tasks they are on, and says those will wait for a member with organizer authority to decide.
3. The member confirms.
4. The system removes the member from the household. They are now a former member.
5. Their `Open` and `Started` tasks become unresolved and wait. Their `Closed` and `Archived` tasks are untouched, and still name them.

## Alternative flows

### The member is on no active tasks

1. Step 2 is skipped. There is nothing to resolve.

### The owner wants to leave

1. The owner hands the household to another member first. See [Transfer ownership](08-transfer-ownership.md).
2. They are then an organizer, and leave by this use case.

## Exception flows

### The actor is the owner and the only member

1. The system refuses and says the household must be deleted instead. See [Delete a household](11-delete-a-household.md).
2. Nothing changes.

### The actor is a minor

1. The system refuses and says a minor is taken out of a household by a member with organizer authority there, or by their guardian. See [Remove a member](09-remove-a-member.md).
2. Nothing changes. No age changes this. What changes it is the guardian making the account a full account. Its holder then leaves any household like anybody else. See [Make a minor account a full account](../../accounts/use-cases/05-make-a-minor-account-a-full-account.md).

## Post-conditions

- The person is a former member, and sees nothing of the household
- Their active tasks are unresolved, and waiting. See [Resolve a former member's tasks](../../tasks/use-cases/08-resolve-a-former-members-tasks.md)
- Their closed and archived tasks still name them, and are unchanged
- Every comment they wrote is unchanged
- The household still has exactly one owner

## Applied business rules

- [A household has exactly one owner, always](../rules.md#a-household-has-exactly-one-owner-always): the owner cannot leave while they hold the household
- [A minor's memberships are their guardian's to decide](../rules.md#a-minors-memberships-are-their-guardians-to-decide): a minor is refused here, and taken out by the household or the guardian instead
- [A former member stays on what they left behind](../rules.md#a-former-member-stays-on-what-they-left-behind): the record of what they did is not rewritten
- [An unresolved task is a task with a former member on it](../../tasks/rules.md#an-unresolved-task-is-a-task-with-a-former-member-on-it): the leaver does not redistribute the household's work
