# Tasks

The household's work: asking for a task, saying who will do it, and moving it through its states until it is finished, or until it is no longer needed.

This is the module the product exists for. A household with no tasks answers no question.

## Actors

- [Owner](../../users.md#owner): sees every task in the household, and can act on any of them
- [Organizer](../../users.md#organizer): sees every task in the household, and can act on the work of any member who is not the owner
- [Member](../../users.md#member): asks for tasks, does tasks, and sees only the tasks that concern them
- [Minor](../../users.md#minor): a child who is a member of the household. A member here in every way: this module makes no distinction for a minor

A [guardian](../../users.md#guardian) is not an actor in this module. Guardianship is authority over an account, and it reaches no task. See [A guardian decides the account, not the household](../accounts/rules.md#a-guardian-decides-the-account-not-the-household).

## Responsibilities

- Creating a task, who its requester and its executor are, and its time slot
- When a task is late
- Editing a task
- Starting, commenting on and closing a task
- Archiving a task that was started and is no longer needed
- Deleting a task
- Resolving the active tasks of a member who has left the household
- Who can see which tasks

## Out of scope

- Who belongs to the household. See the [household module](../household/overview.md).
- Recurrence. Work that comes back is a routine, and the [routines module](../routines/overview.md) makes a task for each time it comes round. Once made, that task is governed here like any other.

## Related modules

- [Household](../household/overview.md): a task exists inside one household, and its requester and executor are members of it
- [Routines](../routines/overview.md): a routine makes tasks, and this module governs each one

## Use cases

See [use-cases/index.md](use-cases/index.md).

## Business rules

See [rules.md](rules.md).
