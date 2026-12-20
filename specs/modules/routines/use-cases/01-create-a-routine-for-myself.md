---
status: draft
updated: 2026-12-20
superseded-by:
---

# Create a routine for myself

As a member, I want to say that a piece of my work comes back so that I do not write the same task every morning.

**Actors:** [Member](../../../users.md#member), [Organizer](../../../users.md#organizer), [Owner](../../../users.md#owner), [Minor](../../../users.md#minor)

## Pre-conditions

- The actor is a member of the household

## Main flow

1. The member writes what the work is.
2. The member chooses the schedule: every day, every *n* days, chosen days of the week, or a date each month.
3. The member sets the period: a start date, and an end date if the work stops on a known date.
4. The member sets the start time and the duration.
5. The system creates the routine in state `Active`, inside that household, with the member as its requester and as its only executor.
6. The first occurrence becomes a task at once. It cannot be started before its date.
7. Every later occurrence shows on the calendar as a preview, and becomes a task when the one before it ends.

## Alternative flows

### The start date is in the future

1. The first occurrence is still a task at once, so the member sees it coming. It waits until its date to be started.

### The start date is a day the schedule does not give

1. The first occurrence is on the first date on or after the start date that the schedule gives.

## Exception flows

### The member names another member as the executor

1. The system refuses and says only the owner and an organizer can set a routine for somebody else.
2. No routine is created. See [Create a routine for another member](02-create-a-routine-for-another-member.md).

### The routine has no description

1. The system refuses and asks what the work is.
2. No routine is created.

### The start time or the duration is missing, or the duration is too long

1. The system refuses and asks for a start time and a duration, no longer than the time between two occurrences of the routine.
2. No routine is created.

### The end date is before the start date

1. The system refuses and asks for an end date on or after the start date.
2. No routine is created.

### No schedule is chosen

1. The system refuses and asks how often the work comes round.
2. No routine is created. A routine with no schedule would make nothing.

## Post-conditions

- The routine exists in state `Active`, with exactly one executor, who is also its requester
- The routine's first occurrence is a task, and every later date its schedule gives inside its period shows as a preview
- The member, the owner and every organizer can see the routine

## Applied business rules

- [A member sets a routine for themselves; naming another member needs authority](../rules.md#a-member-sets-a-routine-for-themselves-naming-another-member-needs-authority): a routine for oneself is open to every role, a minor included
- [A routine makes tasks and is never one](../rules.md#a-routine-makes-tasks-and-is-never-one): what the routine holds, and what it makes
- [An occurrence becomes a task when the one before it ends](../rules.md#an-occurrence-becomes-a-task-when-the-one-before-it-ends): when the first occurrence and every later one appears
- [A routine is visible to the people its occurrences are visible to](../rules.md#a-routine-is-visible-to-the-people-its-occurrences-are-visible-to): who can see it from now on
