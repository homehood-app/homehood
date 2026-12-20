---
status: draft
updated: 2026-12-20
superseded-by:
---

# Do an occurrence of a routine

As the executor of an occurrence, I want to do today's turn of a routine so that the work is done and the record shows I did it.

**Actors:** [Member](../../../users.md#member), [Organizer](../../../users.md#organizer), [Owner](../../../users.md#owner), [Minor](../../../users.md#minor)

## Pre-conditions

- A routine made an occurrence, and the actor is its executor

## Main flow

1. The executor sees the occurrence in their work, next to their other tasks.
2. The occurrence says which routine it came from and which date it is for.
3. The executor starts it. See [Start a task](../../tasks/use-cases/03-start-a-task.md).
4. The executor closes it. See [Close a task](../../tasks/use-cases/05-close-a-task.md).
5. The next occurrence becomes a task at once, so the executor of the next turn sees it straight away. It cannot be started before its date.

## Alternative flows

### The work is no longer needed today

1. The occurrence is archived if it was started, or deleted if it was not. See [Archive a task](../../tasks/use-cases/06-archive-a-task.md) and [Delete a task](../../tasks/use-cases/07-delete-a-task.md).
2. The routine is untouched and records no miss. Somebody decided, so nothing was missed.

### The occurrence is commented on

1. Comments belong to the occurrence, not to the routine. See [Comment on a task](../../tasks/use-cases/04-comment-on-a-task.md).
2. Tuesday's comment stays on Tuesday's occurrence.

## Exception flows

### The executor tries to close the routine

1. There is nothing to close. A routine is never started and never closed, only the occurrence is.
2. Nothing changes.

### The executor tries to do tomorrow's occurrence today

1. They cannot. Tomorrow's occurrence may already be a task, but it cannot be started before its date. This keeps anybody from working through future occurrences ahead of time.
2. Nothing changes.

### The executor does not want this routine at all

1. They cannot change or end a routine somebody else created. They ask the owner or an organizer.
2. Nothing changes. See [Edit a routine](06-edit-a-routine.md) and [End a routine](08-end-a-routine.md).

## Post-conditions

- The occurrence is in `Closed`, which is final, and it is a record of one date
- Earlier occurrences of the same routine are untouched. Every date has its own record
- The routine is unchanged, and still `Active`

## Applied business rules

- [A routine makes tasks and is never one](../rules.md#a-routine-makes-tasks-and-is-never-one): the occurrence is the work, and closing it does nothing to the routine
- [The executor works the task](../../tasks/rules.md#the-executor-works-the-task): nobody does another member's occurrence
- [A task moves in one direction](../../tasks/rules.md#a-task-moves-in-one-direction): an occurrence is begun before it is finished, and `Closed` is final
- [A routine is visible to the people its occurrences are visible to](../rules.md#a-routine-is-visible-to-the-people-its-occurrences-are-visible-to): a member in a rotation sees only the occurrences that fell to them
