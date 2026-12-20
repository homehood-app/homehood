# Routines: Domain

Concepts specific to this module. Terms listed here either only exist in this module or mean something different here than in the shared [domain](../../domain.md).

## Routine

A standing instruction to do a piece of work again and again. A routine holds what the work is, its period, its start time and duration, its schedule, and who does it.

A routine is not a task. It is never started and never closed, because it describes work rather than being work. It makes tasks: see **occurrence** below.

A routine belongs to exactly one household, like everything else in Homehood.

## Period

The dates a routine runs between: a **start date**, required, and an **end date**, optional. A routine with no end date runs until somebody ends it.

## Start time and duration

When each occurrence happens: a **start time** of day, and a **duration**. Every occurrence of a routine has the same ones.

An occurrence belongs to the date it starts on, and it may end on the next one: a routine that starts at 11:30 p.m. and lasts an hour ends at 12:30 a.m. the next day. The start and the end become the [time slot](../../domain.md#time-slot) of the task the occurrence becomes.

The duration is never longer than the time between two occurrences of the routine. A daily routine lasts at most a day; a weekly one can last the whole week. So two occurrences of the same routine never overlap.

## Schedule

How often a routine comes round inside its period. A schedule is one of:

| Schedule | Meaning |
| --- | --- |
| Every day | One occurrence a day |
| Every *n* days | One occurrence every *n* days, counted from the start date |
| Chosen days of the week | One occurrence on each chosen day: Monday and Thursday, or only Sunday |
| Every month, on a chosen date | One occurrence a month, on that date |

## Occurrence

One turn of a routine: the work for one date.

Until it becomes a task, an occurrence is a **preview**. It shows on the calendar, on its date and at its time, for anybody who can see the routine, as far ahead as the period goes. It cannot be started, closed, commented on or changed, because it is not a task yet.

An occurrence becomes a task one at a time, as soon as the one before it has ended. See [An occurrence becomes a task when the one before it ends](rules.md#an-occurrence-becomes-a-task-when-the-one-before-it-ends). From then on it is an ordinary task: everything the shared domain says about a task, and everything in the [tasks rules](../tasks/rules.md), is true of it, with one addition: it cannot be started before its date.

"Occurrence" is the word for its relationship to the routine, not a second kind of task. We do not say "instance" or "repeat".

## Routine state

A routine is in exactly one state at a time:

| State | Meaning |
| --- | --- |
| Active | It makes an occurrence on every date its schedule gives inside its period |
| Paused | It makes none. Everything it holds is kept, and it can become active again |
| Ended | It will make no more, ever. Kept for what it holds |

`Ended` is the end of a routine the household used and does not want anymore, or one that reached its end date. It is kept rather than deleted because by then it carries history: the occurrences it made, who did them, and the misses.

A routine none of whose tasks was ever started is deleted, not ended. There is nothing in it worth keeping.

Deleting a routine removes it. Deleting is not a state.

## Miss

An occurrence that nobody started, found still `Open` when the next occurrence's start time arrives.

A miss is recorded on the routine. It is not a task and not a task state: the waiting task is deleted, and the routine keeps the fact that the work did not happen on that date. A miss cannot be done, closed or undone afterwards.

An occurrence somebody started is never a miss. Work that was begun is real work, and it is left alone.

## Rotation

An ordered list of two or more members who take a routine in turn. A routine either names a single executor or holds a rotation, never both.

A rotation is how the household says "we share this". It is the answer to "whose turn is it?", the recurring form of the question the product exists to answer.

## Turn

Whose occurrence the next one is. On a routine with a single executor the turn never moves. On a routine with a rotation the turn moves one place down the list for every occurrence the routine makes, and starts again at the top when it runs off the end. A missed occurrence does not give a member a second turn.

A preview shows whose turn each future date will be, if nothing about the routine changes before then.

## A member on a routine

Shorthand used by the rules. A member is **on** a routine when they are its requester, its executor, or in its rotation.
