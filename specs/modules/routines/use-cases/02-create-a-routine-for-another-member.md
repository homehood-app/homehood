---
status: draft
updated: 2026-12-20
superseded-by:
---

# Create a routine for another member

As the owner or an organizer, I want to give a member standing work so that the household's routine is set once and not asked for every day.

**Actors:** [Owner](../../../users.md#owner), [Organizer](../../../users.md#organizer)

## Pre-conditions

- The actor is the owner or an organizer of the household
- The chosen executor is a member of the household

## Main flow

1. The owner or organizer writes what the work is.
2. They choose the schedule, the period, the start time and the duration, as in [Create a routine for myself](01-create-a-routine-for-myself.md).
3. They choose the executor: a member of the household.
4. The system creates the routine in state `Active`, with themselves as its requester and the chosen member as its executor.
5. The first occurrence becomes a task at once, with the chosen member as its executor. Every later one shows on the calendar as a preview, and becomes a task when the one before it ends.
6. The executor, the requester, the owner and every organizer see the routine and its occurrences from now on.

## Alternative flows

### The work is shared between members

1. They set a rotation instead of a single executor. See [Set a rotation on a routine](03-set-a-rotation-on-a-routine.md).

## Exception flows

### The actor is a plain member

1. The system refuses and says only the owner and an organizer can set a routine for somebody else.
2. No routine is created. The member can set a routine for themselves. See [Create a routine for myself](01-create-a-routine-for-myself.md).

### An organizer chooses the owner as the executor

1. The system refuses and says an organizer cannot act on the owner's work.
2. No routine is created. The owner sets their own routines.

### The start time or the duration is missing, or the duration is too long

1. The system refuses and asks for a start time and a duration, no longer than the time between two occurrences of the routine.
2. No routine is created.

### The end date is before the start date

1. The system refuses and asks for an end date on or after the start date.
2. No routine is created.

### The chosen executor is not a member of the household

1. The system refuses and says the person is not in this household.
2. No routine is created.

## Post-conditions

- The routine exists in state `Active`, with one requester and one executor, who are two different members
- The executor cannot change, pause or end the routine. They do each occurrence
- The requester, the executor, the owner and every organizer can see the routine

## Applied business rules

- [A member sets a routine for themselves; naming another member needs authority](../rules.md#a-member-sets-a-routine-for-themselves-naming-another-member-needs-authority): naming another member needs organizer authority
- [An organizer cannot act on the owner's routines](../rules.md#an-organizer-cannot-act-on-the-owners-routines): authority over a member's routine stops at the owner
- [The executor of an occurrence is whoever's turn it is](../rules.md#the-executor-of-an-occurrence-is-whoevers-turn-it-is): every occurrence goes to the named executor
- [A routine is visible to the people its occurrences are visible to](../rules.md#a-routine-is-visible-to-the-people-its-occurrences-are-visible-to): the requester keeps sight of work they asked for
