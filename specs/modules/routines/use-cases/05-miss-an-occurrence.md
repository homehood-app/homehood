---
status: draft
updated: 2026-12-20
superseded-by:
---

# Miss an occurrence

As the executor of a routine, I want yesterday's untouched turn to go away so that what I see today is what I can do today.

**Actors:** [Member](../../../users.md#member), [Organizer](../../../users.md#organizer), [Owner](../../../users.md#owner), [Minor](../../../users.md#minor)

## Pre-conditions

- A routine has an occurrence still in `Open`
- The start time of the next occurrence arrives

## Main flow

1. The system finds the earlier task still in `Open`: nobody started it. Its time slot has already ended, because a routine's duration never runs past the next start.
2. The system deletes it.
3. The system records a miss on the routine, for that date.
4. The next occurrence becomes a task.

## Alternative flows

### The earlier occurrence was started

1. The system leaves it exactly as it is.
2. The routine records no miss. The work was begun, so it was not missed.
3. Its executor closes it when the work is done, or it is archived like any other started task.
4. The next occurrence becomes a task as well. This is the only case in which a routine has two tasks at once: the work somebody began, and the current turn.

### The earlier occurrence was closed or archived

1. Then the next occurrence already became a task when it ended. There is nothing to record.

### The household was away for a week

1. Every date in the week records a miss, one for each occurrence the routine made and nobody did.
2. One task is waiting at the end of it: the current occurrence.

## Exception flows

### The executor wants to do the missed date now

1. They cannot. The occurrence is gone, and a miss cannot be done, closed or undone.
2. The record keeps the miss. If the work still needs doing, somebody creates an ordinary task for it. See [Create a task](../../tasks/use-cases/01-create-a-task.md).

### Somebody wants to remove a miss from the record

1. They cannot. A miss is a record of a date on which the work did not happen.
2. Deleting the routine removes its misses with it, because it removes the routine. See [Delete a routine](09-delete-a-routine.md).

## Post-conditions

- Exactly one task of the routine is in `Open`: the current occurrence
- The routine holds a miss for each date nobody did and nobody started
- No deleted occurrence had been started. Nothing anybody worked on was removed
- A miss is on the routine, never on a task, so it cannot be closed and cannot be counted as work

## Applied business rules

- [Nothing that was started is lost, and nothing nobody did waits forever](../rules.md#nothing-that-was-started-is-lost-and-nothing-nobody-did-waits-forever): one open occurrence at a time, and what the miss is
- [An occurrence becomes a task when the one before it ends](../rules.md#an-occurrence-becomes-a-task-when-the-one-before-it-ends): the new occurrence appears whatever happened to the one before
- [Archiving ends a task that was started](../../tasks/rules.md#archiving-ends-a-task-that-was-started): nothing started is deleted, nothing unstarted is kept
- [Who can end a task](../../tasks/rules.md#who-can-end-a-task): the routine deletes its own waiting occurrence
