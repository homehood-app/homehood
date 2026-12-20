---
status: draft
updated: 2026-10-07
superseded-by:
---

# Create a task

As a member, I want to ask for a piece of work so that it has somebody attached to it.

**Actors:** [Member](../../../users.md#member), [Organizer](../../../users.md#organizer), [Owner](../../../users.md#owner), [Minor](../../../users.md#minor)

## Pre-conditions

- The actor is a member of the household

## Main flow

1. The member writes what the task is.
2. The member sets the time slot: a start and an end, each a date and a time.
3. The member chooses the executor: themselves, or another member of the household.
4. The system creates the task in state `Open`, inside that household.
5. The system records the member as the requester, and the chosen member as the executor.

## Alternative flows

### No executor is chosen

1. The system makes the requester the executor as well.

### The executor is somebody else

1. The requester and the executor are two different members.
2. Both of them see the task from now on, and so do the owner and every organizer.

## Exception flows

### The chosen executor is not a member of the household

1. The system refuses and says the person is not in this household.
2. No task is created.

### The time slot is missing or incomplete

1. The system refuses and asks for a start and an end, each with a date and a time.
2. No task is created.

### The end is not after the start

1. The system refuses and asks for an end after the start.
2. No task is created.

### The task has no description

1. The system refuses and asks what the task is.
2. No task is created.

## Post-conditions

- The task exists in state `Open`
- The task has a time slot, with a start and an end
- The task has exactly one requester and exactly one executor, both members of the household
- The requester, the executor, the owner and every organizer can see it

## Applied business rules

- [Every task has a time slot](../rules.md#every-task-has-a-time-slot): no task is created without a start and an end
- [Any member can request work from any member](../rules.md#any-member-can-request-work-from-any-member): asking somebody else is not reserved to a role
- [A minor works like any other member](../rules.md#a-minor-works-like-any-other-member): a minor asks any member, whatever kind of account that member holds
- [Every task has a requester and an executor](../rules.md#every-task-has-a-requester-and-an-executor): one of each, fixed at creation
- [A task is visible to its requester, its executor, the owner and every organizer](../rules.md#a-task-is-visible-to-its-requester-its-executor-the-owner-and-every-organizer): who can see it from now on
