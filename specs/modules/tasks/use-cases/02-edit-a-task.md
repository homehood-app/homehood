---
status: draft
updated: 2026-10-06
superseded-by:
---

# Edit a task

As the requester of a task, or the owner or an organizer, I want to change what it says so that it describes the real work.

**Actors:** [Member](../../../users.md#member), [Organizer](../../../users.md#organizer), [Owner](../../../users.md#owner), [Minor](../../../users.md#minor)

## Pre-conditions

- The task exists and is not `Archived`
- The actor is its requester, the owner, or an organizer

## Main flow

1. The actor changes the description of the task, its time slot, or both.
2. The system saves the change.

## Alternative flows

### The executor is changed

1. The actor chooses a different member of the household as the executor.
2. The system changes the executor.
3. The previous executor stops seeing the task, unless they are the requester, the owner or an organizer.
4. If the task was `Started`, the system returns it to `Open`. Nobody inherits work already begun by somebody else.

### An organizer edits another member's task

1. They can, on any task in the household except one where the owner is the executor.

## Exception flows

### The actor is the executor, not the requester

1. The system refuses and says only the requester, the owner or an organizer edits the task. The executor can comment on it instead. See [Comment on a task](04-comment-on-a-task.md).
2. Nothing changes.

### The task is archived

1. The system refuses and says an archived task cannot be edited.
2. Nothing changes.

### The time slot is emptied, left incomplete, or ends before it starts

1. The system refuses and asks for a start and an end, each with a date and a time, the end after the start.
2. Nothing changes.

### The new executor is not a member of the household

1. The system refuses and says the person is not in this household.
2. Nothing changes.

## Post-conditions

- The task says what the editor wrote, and has the time slot the editor set
- The task still has a time slot, with a start and an end
- The task still has exactly one requester and one executor, both members of the household
- A task whose executor changed is not `Started`

## Applied business rules

- [Every task has a time slot](../rules.md#every-task-has-a-time-slot): the time slot can change, and cannot be removed
- [The requester decides what is asked](../rules.md#the-requester-decides-what-is-asked): the requester, the owner and the organizers edit; the executor does not
- [Every task has a requester and an executor](../rules.md#every-task-has-a-requester-and-an-executor): changing the executor replaces them, it does not add one
- [An organizer cannot act on the owner's work](../rules.md#an-organizer-cannot-act-on-the-owners-work): an organizer stops at the owner
