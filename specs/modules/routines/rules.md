# Routines: Business Rules

## A routine makes tasks and is never one

A routine describes work. An occurrence, once it is a task, is the work.

- A routine holds what the work is, its period, its start time and duration, its schedule, and who does it
- A routine has a routine state, `Active`, `Paused` or `Ended`, and never a task state
- A routine is never started and never closed
- Every occurrence that became a task is an ordinary task. The [tasks rules](../tasks/rules.md) govern it from that moment, with no exception
- Closing an occurrence does nothing to the routine. The routine carries on

## A routine has a period, a start time, a duration and a schedule

- The start date is required. The end date is optional, and a routine without one runs until somebody ends it
- The end date, when there is one, is on or after the start date
- The start time and the duration are required. The duration is longer than zero, and never longer than the time between two occurrences of the routine
- An occurrence belongs to the date it starts on, and may end on the next date
- The schedule is required. A routine with no schedule would make nothing
- A monthly routine set to a date the month does not have makes its occurrence on the last day of that month
- When an `Active` routine passes its end date, it becomes `Ended` on its own

## Every future occurrence shows on the calendar

A routine works like a recurring event in a calendar.

- An `Active` routine shows a preview of its occurrence on every date its schedule gives, inside its period, however far ahead. A routine with no end date shows them without limit
- A preview shows the work, the date, the start and end, and whose turn it will be
- A preview is not a task. It cannot be started, closed, commented on, edited or deleted. Changing what the previews show means changing the routine
- A `Paused` or `Ended` routine shows no previews
- Whoever can see the routine sees its previews. See [A routine is visible to the people its occurrences are visible to](#a-routine-is-visible-to-the-people-its-occurrences-are-visible-to)

## An occurrence becomes a task when the one before it ends

One task per routine at a time, as far as possible, and tomorrow's turn visible as soon as today's is done.

- The first occurrence becomes a task when the routine is created
- Each later occurrence becomes a task as soon as the task before it is `Closed`, `Archived` or deleted
- If the task before it has not ended by the start of the occurrence, the occurrence becomes a task at its start anyway. See [Nothing that was started is lost, and nothing nobody did waits forever](#nothing-that-was-started-is-lost-and-nothing-nobody-did-waits-forever)
- The task is created in `Open`, with the routine's requester as its requester, the member whose turn it is as its executor, and the occurrence's start and end as its time slot
- **An occurrence cannot be started before its date.** It can be seen, planned and commented on earlier, but the work is done on its day. This is what stops anybody from working through future occurrences ahead of time
- Only occurrences inside the routine's period become tasks. After the last one, nothing follows
- A `Paused` or `Ended` routine makes no task

## Nothing that was started is lost, and nothing nobody did waits forever

When an occurrence's start arrives and the task before it has not ended:

- If the earlier task is `Open`, it is deleted, and the routine records a **miss** for its date
- If the earlier task is `Started`, it is left exactly as it is. The routine records no miss, because the work was begun. It stays an ordinary task, and its executor closes it or it is archived. Only in this case does a routine have two tasks at once
- A miss belongs to the routine, not to a task. It cannot be done, closed or undone
- Because the duration never runs past the next occurrence's start, the earlier task's time slot has always ended by then. Nobody loses an occurrence while it is still in its time

## The executor of an occurrence is whoever's turn it is

- A routine names exactly one executor, or holds a rotation of two or more members. Never both, and never none
- With one executor, every occurrence goes to them
- With a rotation, each occurrence goes to the next member down the list, and the list starts again at the top
- The turn moves when an occurrence becomes a task. A missed occurrence does not give a member a second turn
- Every member in a rotation is a member of the household, and was when they were put in it
- A member who leaves a rotation does not shift the turns already taken. The record of who did which occurrence stands

## A member sets a routine for themselves; naming another member needs authority

A single task can be asked of anybody. A routine binds somebody's future, possibly with no end, and that is not the same act.

- Any member can create a routine with themselves as its only executor. A minor can too
- Only the owner and an organizer can create a routine that names another member as its executor
- Only the owner and an organizer can create or change a rotation, because a rotation names other members
- A member can change, pause, end or delete a routine they created for themselves
- The owner and any organizer can change, pause, end or delete any routine in the household
- A member who is the executor of a routine somebody else created cannot change it, pause it or end it. They do each occurrence, and that is the whole of their part
- This narrows nothing in [Any member can request work from any member](../tasks/rules.md#any-member-can-request-work-from-any-member). Asking for one task stays open to everybody

## An organizer cannot act on the owner's routines

Authority over routines stops at the owner, as it does over tasks. See [An organizer cannot act on the owner's work](../tasks/rules.md#an-organizer-cannot-act-on-the-owners-work).

- An organizer can create and change a routine for any member who is not the owner
- A routine whose executor is the owner can be acted on by the owner alone
- An organizer cannot put the owner into a rotation, and cannot remove the owner from one. The owner does that

## A routine with a former member on it pauses

A routine points forwards, so it cannot keep making work for somebody who left.

- When a member on a routine stops being a member, the routine pauses at once. It makes no further task and shows no previews
- It pauses even when the rotation still holds enough members to carry on. The household decides whether the turns stay as they were
- Tasks the routine already made keep the former member and follow [An unresolved task is a task with a former member on it](../tasks/rules.md#an-unresolved-task-is-a-task-with-a-former-member-on-it)
- A member with organizer authority resolves the routine: give it a new executor or fix its rotation and make it active again, or end it
- The routine keeps the former member on the occurrences they did. See [A former member stays on what they left behind](../household/rules.md#a-former-member-stays-on-what-they-left-behind)

## Pausing keeps a routine; ending stops it for good

- A `Paused` routine keeps its period, start time, duration, schedule, executor or rotation, turn and record. Making it active again resumes the schedule from that day: the next occurrence on or after that day becomes a task at once, unless a task of the routine is still waiting. It does not make the occurrences the pause skipped, and it records no miss for them
- `Ended` is final. An ended routine never becomes active again, and its end date cannot be moved to bring it back. The household writes a new routine instead
- Ending a routine deletes its waiting task in `Open`, if it has one, and leaves every other task exactly as it is
- A routine with at least one task that was started is ended, not deleted
- A routine none of whose tasks was ever started is deleted. Deleting removes the routine, its waiting task, and its record of misses

## A routine is visible to the people its occurrences are visible to

- Its executor sees it. Every member in its rotation sees it
- Its requester sees it, even when somebody else does the work
- The owner and every organizer see every routine in the household
- No other member sees it
- Who sees an occurrence once it is a task is decided by [A task is visible to its requester, its executor, the owner and every organizer](../tasks/rules.md#a-task-is-visible-to-its-requester-its-executor-the-owner-and-every-organizer). A member in a rotation sees the routine and its previews, and sees only the tasks that fell to them
