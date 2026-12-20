---
status: draft
updated: 2026-12-20
superseded-by:
---

# Edit a routine

As the owner, an organizer, or the member who set it, I want to change a routine so that it matches how the household actually works.

**Actors:** [Owner](../../../users.md#owner), [Organizer](../../../users.md#organizer), [Member](../../../users.md#member), [Minor](../../../users.md#minor)

## Pre-conditions

- The routine exists and is `Active` or `Paused`
- The actor is the owner, an organizer, or the member who created the routine for themselves

## Main flow

1. The actor changes what the work is, the schedule, the period, the start time, the duration, or the executor.
2. The system saves the routine.
3. The change applies to every occurrence that becomes a task from now on, and the previews on the calendar show it at once.
4. Occurrences that already exist are untouched.

## Alternative flows

### The schedule changes

1. The next occurrence appears on the first date the new schedule gives, on or after today.
2. A waiting occurrence from the old schedule stays waiting until it is done, or until the next occurrence replaces it. See [Miss an occurrence](05-miss-an-occurrence.md).

### The period, the start time or the duration changes

1. The previews move at once.
2. A task the routine already made keeps the time slot it was made with. Whoever can edit that task changes it as a task.
3. An end date set in the past, or today, ends the routine. See [End a routine](08-end-a-routine.md).

### The executor changes

1. Occurrences that already exist keep the executor they were made with. Nobody is given work they were not asked for, and nobody loses credit for work they did.
2. The next occurrence goes to the new executor.
3. Changing a single executor to a rotation, or back, is [Set a rotation on a routine](03-set-a-rotation-on-a-routine.md).

### The member changes their own routine

1. A member can change every part of a routine they created for themselves, as long as they stay its only executor.

## Exception flows

### A member changes the executor of their own routine to somebody else

1. The system refuses and says only the owner and an organizer can set a routine for another member.
2. Nothing changes.

### The executor of somebody else's routine tries to change it

1. The system refuses and says the routine belongs to whoever set it.
2. Nothing changes. They do each occurrence, and they ask the owner or an organizer for a change.

### An organizer changes a routine whose executor is the owner

1. The system refuses and says an organizer cannot act on the owner's work.
2. Nothing changes.

### The routine is `Ended`

1. The system refuses and says an ended routine does not change.
2. Nothing changes. The household writes a new routine.

## Post-conditions

- The routine holds the new description, schedule, period, start time, duration or executor
- Every occurrence that already exists is unchanged, including the one waiting
- The routine's state is the state it was in before the change

## Applied business rules

- [A member sets a routine for themselves; naming another member needs authority](../rules.md#a-member-sets-a-routine-for-themselves-naming-another-member-needs-authority): who may change what
- [An organizer cannot act on the owner's routines](../rules.md#an-organizer-cannot-act-on-the-owners-routines): authority stops at the owner
- [An occurrence becomes a task when the one before it ends](../rules.md#an-occurrence-becomes-a-task-when-the-one-before-it-ends): when the new schedule takes effect
- [A routine makes tasks and is never one](../rules.md#a-routine-makes-tasks-and-is-never-one): editing the routine does not edit the tasks it already made
