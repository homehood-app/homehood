---
status: draft
updated: 2026-10-08
superseded-by:
---

# Remove a member

As a member with organizer authority, I want to remove a member so that the household matches who really lives here.

**Actors:** [Owner](../../../users.md#owner), [Organizer](../../../users.md#organizer), [Guardian](../../../users.md#guardian)

## Pre-conditions

- The household exists
- The person to remove is a member of it
- The actor has organizer authority in the household, **or** is the guardian of the minor being removed

## Main flow

1. The actor selects the member to remove.
2. The system shows the active tasks that member is on.
3. The actor decides, per task: give it to another member, archive it, or delete it. The actor can also discard the lot, or leave them all for later.
4. The actor confirms.
5. The system applies the choices and removes the member. They are now a former member.

## Alternative flows

### The member is on no active tasks

1. Step 2 and step 3 are skipped.

### The member is a minor

1. The flow is the same, and the account is not touched. The child stops being a member of this household and keeps every other household they belong to.
2. A minor account does not need a household to exist. Only its guardian ends it. See [Delete a minor account](../../accounts/use-cases/07-delete-a-minor-account.md).
3. The child cannot do this themselves. This use case is one of the two ways a minor leaves a household, and the other is the same use case with the guardian as the actor. See [Leave a household](10-leave-a-household.md).

### The actor is the guardian of the minor, and has no organizer authority here

1. The guardian can take their child out of a household they are not a member of, and cannot see into. Removing a membership is not reading a household.
2. Step 2 and step 3 do not happen. The guardian is shown nothing of the work and chooses nothing about it.
3. Instead the system tells the guardian that the household may have work of the child's left to settle, without saying what it is or how much.
4. The child's `Open` and `Started` tasks become unresolved and wait for a member with organizer authority in that household. See [Resolve a former member's tasks](../../tasks/use-cases/08-resolve-a-former-members-tasks.md).

### The actor has organizer authority and is also the guardian

1. They act as a member of the household: they see the work and they resolve it, as in the main flow. Being the guardian takes nothing away.

### The actor discards the lot

1. The system archives every `Started` task and deletes every `Open` one.

### The actor leaves them for later

1. The tasks become unresolved, exactly as if the member had left on their own.
2. Anybody with organizer authority finishes the job later. See [Resolve a former member's tasks](../../tasks/use-cases/08-resolve-a-former-members-tasks.md).

## Exception flows

### The target is the owner

1. The system refuses and says the owner cannot be removed. The owner hands the household on first. See [Transfer ownership](08-transfer-ownership.md).
2. Nothing changes.

### An organizer tries to remove another organizer

1. The system refuses and says an organizer cannot remove a peer. Only the owner can, after demoting them.
2. Nothing changes.

### A guardian tries to remove somebody who is not their minor

1. The system refuses. Guardianship reaches one account and no other member of the household.
2. Nothing changes.

### Organizer authority tries to remove a minor's guardian in order to remove the minor

1. Nothing of the sort happens. The two memberships are separate: removing the guardian from the household leaves the child a member of it.
2. To take the child out as well, the actor removes the child too.

## Post-conditions

- The person is a former member of this household, and sees nothing of it
- Their account is untouched, whatever kind it is. A removed minor keeps their minor account, their guardian, and every other household they belong to
- Every active task the actor resolved has a current member on it, or is archived, or is gone
- Every active task the actor did not resolve, or could not see, is unresolved and waiting
- The person's closed and archived tasks still name them, and are unchanged
- The household still has exactly one owner

## Applied business rules

- [The owner and the organizers decide who belongs](../rules.md#the-owner-and-the-organizers-decide-who-belongs): removal from inside is theirs, and an organizer cannot reach the owner or a peer
- [A minor's memberships are their guardian's to decide](../rules.md#a-minors-memberships-are-their-guardians-to-decide): the guardian is the second person who can take a minor out, and the account survives it
- [A household is a closed boundary](../rules.md#a-household-is-a-closed-boundary): a guardian removes without seeing in
- [A household has exactly one owner, always](../rules.md#a-household-has-exactly-one-owner-always): the owner cannot be removed
- [A former member stays on what they left behind](../rules.md#a-former-member-stays-on-what-they-left-behind): the record of what they did is not rewritten
- [An unresolved task is a task with a former member on it](../../tasks/rules.md#an-unresolved-task-is-a-task-with-a-former-member-on-it): the remover may resolve now or leave it for later, and a guardian always leaves it
- [Only the guardian ends a minor account](../../accounts/rules.md#only-the-guardian-ends-a-minor-account): removal is not deletion
