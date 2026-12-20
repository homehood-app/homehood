# Tasks: Business Rules

## Every task has a requester and an executor

They are two roles on the task, not two people. One member asking for their own work is both.

- The requester is the member who asked for the task
- The executor is the member who will do it
- A task has exactly one of each
- Both were members of the household when they were put on the task
- Neither is ever emptied. A member who leaves stays on their tasks

## Every task has a time slot

A task answers "is it done?", and that question needs a "when".

- Every task has a time slot: a start and an end, each with a date and a time. Neither is ever empty
- The end is after the start
- The requester sets it when they create the task. It can be in the past: a task created late is late from the start
- Whoever can edit the task can change its time slot. See [The requester decides what is asked](#the-requester-decides-what-is-asked)
- The start is when the work is planned to begin. It does not stop the executor from starting earlier or later
- A task that is `Open` or `Started` after its end is late. Being late changes nothing else: the task keeps its state and can still be started, closed or archived
- A `Closed` or `Archived` task is never late
- Which time zone a time slot is read in is not specified yet

## Any member can request work from any member

Asking is not an act of authority.

- Any member can create a task with themselves as the executor
- Any member can create a task with any other member as the executor
- A minor can do both

## The executor works the task

Moving a task through `Started` and `Closed` is the executor's act. Nobody does another member's work for them.

- Only the executor starts their task
- Only the executor closes their task

## The requester decides what is asked

Doing a task is not deciding what it is. The executor works the task, and does not rewrite it or hand it to somebody else.

- The requester can edit their task, including who the executor is
- The owner and any organizer can edit any task in the household, within [An organizer cannot act on the owner's work](#an-organizer-cannot-act-on-the-owners-work)
- An executor who is not the requester cannot edit the task. They can comment on it

## A task moves in one direction

| From | To | By |
| --- | --- | --- |
| `Open` | `Started` | the executor begins the work |
| `Started` | `Closed` | the executor finishes the work |
| `Started` | `Archived` | the task is no longer needed |

- An `Open` task cannot be closed. Work is begun before it is finished
- An `Open` task that is no longer needed is deleted, not archived
- `Closed` and `Archived` are final. Neither reopens

## An unresolved task is a task with a former member on it

A task whose requester or executor has left the household keeps them. See [A former member stays on what they left behind](../household/rules.md#a-former-member-stays-on-what-they-left-behind).

- A `Closed` or `Archived` task with a former member on it is finished. There is nothing to resolve
- An `Open` or `Started` task with a former member on it is **unresolved**. It is not lost, and is not silently handed to somebody else. It waits
- Only a member with organizer authority resolves it: reassign it, archive it, or delete it
- Resolving all of them at once archives every `Started` task and deletes every `Open` one
- A member who leaves on their own does not resolve their own tasks. Redistributing the household's work is the household's call
- A member with organizer authority who removes somebody may resolve their tasks in the same step, or leave them unresolved
- A guardian who takes their minor out of a household never resolves anything. They cannot see the work, so it always waits for the household

## A task is visible to its requester, its executor, the owner and every organizer

- The executor sees it
- The requester sees it, even when somebody else is the executor
- The owner and every organizer see every task in the household
- No other member sees it

## A minor works like any other member

This module makes no distinction for a minor. Minor is a kind of account, not a role, and it takes nothing away from the work.

- Every rule in this module that says "member" includes a minor
- A minor who belongs to two households has two separate sets of work. Neither household sees the other's, and neither one is told the child has another
- A guardian is nobody here. A guardian who is not a member of the household sees none of the child's work in it, and a guardian who is a member sees exactly what their own role shows them
- No account can act on a minor's task because of who they are to the child. Authority over a task comes from a role in the household and from nowhere else

## Archiving ends a task that was started

`Archived` is where a task goes when it was begun and then stopped: canceled, overtaken, or no longer needed. It is kept rather than deleted because by then it carries history.

- Only a task in `Started` can be archived
- A task that was never started is deleted, not archived
- A task that is `Closed` stays closed. Finished is not the same as canceled

## Who can end a task

- The requester can delete a task that has not been started
- The owner and any organizer can delete any task in the household
- The executor, the requester, the owner and any organizer can archive a started task
- Deleting removes the task and everything attached to it

## An organizer cannot act on the owner's work

Authority over a member's work stops at the owner, as authority over members does. See [Authority over members runs owner, organizer, member](../household/rules.md#authority-over-members-runs-owner-organizer-member).

- An organizer can edit, archive or delete the task of any member who is not the owner
- A task whose executor is the owner can be acted on by the owner alone
