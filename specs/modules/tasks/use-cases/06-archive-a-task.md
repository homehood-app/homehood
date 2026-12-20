---
status: draft
updated: 2026-10-07
superseded-by:
---

# Archive a task

As a member who can see a started task that is no longer needed, I want to end it without losing what it holds.

**Actors:** [Member](../../../users.md#member), [Organizer](../../../users.md#organizer), [Owner](../../../users.md#owner), [Minor](../../../users.md#minor)

## Pre-conditions

- The task exists and is in state `Started`
- The actor is its executor, its requester, the owner, or an organizer

## Main flow

1. The member says the task is no longer needed, and gives the reason.
2. The system sets the task to `Archived`.
3. The task leaves the active lists, and stays readable with everything on it: its comments, who started it, and when.

## Alternative flows

### The work is needed again later

1. A new task is created for it. An archived task is not reopened.

## Exception flows

### The task was never started

1. The system refuses and says a task that was never started is deleted instead. See [Delete a task](07-delete-a-task.md).
2. Nothing changes.

### The task is closed

1. The system refuses and says a finished task is not the same as a canceled one.
2. Nothing changes.

## Post-conditions

- The task is in state `Archived`, which is final
- The task and its comments are still readable
- The task takes no new comments and cannot be edited, started or closed

## Applied business rules

- [A task moves in one direction](../rules.md#a-task-moves-in-one-direction): `Archived` is reachable only from `Started`
- [Archiving ends a task that was started](../rules.md#archiving-ends-a-task-that-was-started): only a started task is archived, and it is kept for what it holds
- [Who can end a task](../rules.md#who-can-end-a-task): who may do it
- [A minor works like any other member](../rules.md#a-minor-works-like-any-other-member): a minor archives a started task of theirs, the same as any member
- [An organizer cannot act on the owner's work](../rules.md#an-organizer-cannot-act-on-the-owners-work): an organizer stops at the owner
