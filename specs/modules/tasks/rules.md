# Tasks — Business Rules

## Every task has a requester and an executor

They are two roles on the task, not two people. One member asking for their own work is both.

- The requester is the member who asked for the task
- The executor is the member who will do it
- A task has exactly one of each
- Both were members of the household when they were put on the task
- Neither is ever emptied. A member who leaves stays on their tasks

## Any member can request work from any member

Asking is not an act of authority. See [[decisions/0002-any-member-can-give-work-to-another]].

- Any member can create a task with themselves as the executor
- Any member can create a task with any other member as the executor
- A minor can do both

## The executor works the task

Moving a task through `Started` and `Closed` is the executor's act. Nobody does another member's work for them.

- Only the executor starts their task
- Only the executor closes their task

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

A task whose requester or executor has left the household keeps them. See [[modules/household/rules#a-former-member-stays-on-what-they-left-behind]].

- A `Closed` or `Archived` task with a former member on it is finished. There is nothing to resolve
- An `Open` or `Started` task with a former member on it is **unresolved**, and waits
- Only a member with organizer authority resolves it: reassign it, archive it, or delete it
- Resolving all of them at once archives every `Started` task and deletes every `Open` one

## A task is visible to its requester, its executor, the owner and every organizer

- The executor sees it
- The requester sees it, even when somebody else is the executor
- The owner and every organizer see every task in the household
- No other member sees it

## A minor works like any other member

This module makes no distinction for a minor. Minor is a kind of account, not a role, and it takes nothing away from the work — see [[decisions/0006-a-minor-is-an-account-kind-not-a-household-role]].

- Every rule in this module that says "member" includes a minor
- A minor sees the same tasks as any member: the ones where they are the requester or the executor
- A minor sees who requested the task, who will do it, which state it is in, and every comment on it
- A minor creates, edits, starts, closes, comments on, archives and deletes exactly as a member does
- A minor asks any member for work, whatever kind of account that member holds. **Any member can request work from any member** holds with no exception for a minor
- A minor who belongs to two households has two separate sets of work. Neither household sees the other's, and neither one is told the child has another
- A guardian is nobody here. A guardian who is not a member of the household sees none of the child's work in it, and a guardian who is a member sees exactly what their own role shows them — see [[modules/accounts/rules#a-guardian-decides-the-account-not-the-household]]
- No account can act on a minor's task because of who they are to the child. Authority over a task comes from a role in the household and from nowhere else

The **Minor** row of a **By role** table in this module says the same as the **Member** row. The row is there so that a reader can see it was answered, not forgotten. No table in this module needs a **Guardian** row, because the answer is always `Nothing.`

## Archiving ends a task that was started

`Archived` is where a task goes when it was begun and then stopped — cancelled, overtaken, or no longer needed. It is kept rather than deleted because by then it carries history.

- Only a task in `Started` can be archived
- A task that was never started is deleted, not archived
- A task that is `Closed` stays closed. Finished is not the same as cancelled

## Who can end a task

- The requester can delete a task that has not been started
- The owner and any organizer can delete any task in the household
- The executor, the requester, the owner and any organizer can archive a started task
- Deleting removes the task and everything attached to it

## An organizer cannot act on the owner's work

Mirrors [[modules/household/rules#authority-over-members-runs-owner-organizer-member]]. Authority over a member's work stops at the owner.

- An organizer can edit, archive or delete the task of any member who is not the owner
- A task whose executor is the owner can be acted on by the owner alone
