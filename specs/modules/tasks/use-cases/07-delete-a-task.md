---
status: draft
updated: 2026-10-07
superseded-by:
---

# Delete a task

As the requester of a task nobody has begun, or as the owner or an organizer, I want to remove a task completely.

**Actors:** [Member](../../../users.md#member), [Organizer](../../../users.md#organizer), [Owner](../../../users.md#owner), [Minor](../../../users.md#minor)

## Pre-conditions

- The task exists
- The actor is the owner or an organizer, or is the requester of a task that is still `Open`

## Main flow

1. The member selects the task.
2. The system warns that deleting removes the task and its comments, and cannot be undone.
3. The member confirms.
4. The system deletes the task and everything attached to it.

## Alternative flows

### The requester deletes a task nobody started

1. They can. A task that was never begun holds nothing worth keeping.

### The owner or an organizer deletes a started task

1. They can, at any state. Archiving is the gentler option and keeps the history. See [Archive a task](06-archive-a-task.md).

## Exception flows

### The requester tries to delete a task that is already started

1. The system refuses and says the work has begun, so it is archived rather than deleted. See [Archive a task](06-archive-a-task.md).
2. Nothing changes.

### The executor tries to delete a task they did not request

1. The system refuses.
2. Nothing changes.

## Post-conditions

- The task no longer exists
- Its comments no longer exist
- Nobody sees it anymore

## Applied business rules

- [Who can end a task](../rules.md#who-can-end-a-task): the requester before it starts, the owner and organizers at any time
- [A minor works like any other member](../rules.md#a-minor-works-like-any-other-member): a minor deletes a task they requested while it is still `Open`, the same as any member
- [Archiving ends a task that was started](../rules.md#archiving-ends-a-task-that-was-started): once started, the way out is archiving
- [An organizer cannot act on the owner's work](../rules.md#an-organizer-cannot-act-on-the-owners-work): an organizer stops at the owner
