---
status: draft
updated: 2026-12-20
superseded-by:
---

# Delete a routine

As the owner, an organizer, or the member who set it, I want to remove a routine that never ran so that a mistake does not stay on the record as history.

**Actors:** [Owner](../../../users.md#owner), [Organizer](../../../users.md#organizer), [Member](../../../users.md#member), [Minor](../../../users.md#minor)

## Pre-conditions

- The routine exists, and none of its tasks was ever started
- The actor is the owner, an organizer, or the member who created the routine for themselves

## Main flow

1. The actor deletes the routine.
2. The system removes it, with its waiting task, its schedule, its executor or rotation, and its record of misses.
3. Nothing is left. Nobody ever started its work, so there is nothing to keep.

## Alternative flows

### At least one of the routine's tasks was started

1. It cannot be deleted. It is ended instead, and kept. See [End a routine](08-end-a-routine.md).
2. This is the same line [Archiving ends a task that was started](../../tasks/rules.md#archiving-ends-a-task-that-was-started) draws for a task.

### The routine was set up for a start date in the future

1. Its first task cannot have been started yet, so it is deleted.

## Exception flows

### One of the routine's tasks was started

1. The system refuses and says a routine that ran is ended, not deleted.
2. Nothing changes.

### The executor of somebody else's routine tries to delete it

1. The system refuses and says the routine belongs to whoever set it.
2. Nothing changes.

### An organizer deletes a routine whose executor is the owner

1. The system refuses and says an organizer cannot act on the owner's work.
2. Nothing changes.

## Post-conditions

- The routine does not exist
- The only task removed was one nobody had started
- Nothing was lost that recorded something the household did

## Applied business rules

- [Pausing keeps a routine; ending stops it for good](../rules.md#pausing-keeps-a-routine-ending-stops-it-for-good): a routine that ran is ended, one that never ran is deleted
- [A member sets a routine for themselves; naming another member needs authority](../rules.md#a-member-sets-a-routine-for-themselves-naming-another-member-needs-authority): who may delete what
- [An organizer cannot act on the owner's routines](../rules.md#an-organizer-cannot-act-on-the-owners-routines): authority stops at the owner
