# Routines

The recurring part of the household's work. A routine is a standing instruction, like "the dishes, every day from 8 to 9 p.m., Lucy", and it makes one ordinary task each time the work comes round.

Homehood is a routine manager. This is the module that earns the name. Without it the household writes the same task again every morning.

A routine works like a recurring event in a calendar: look at any date inside its period, a year from now if you like, and its occurrence is there.

## Actors

- [Owner](../../users.md#owner): sees every routine in the household, and can act on any of them
- [Organizer](../../users.md#organizer): sees every routine in the household, and can act on any whose executor is not the owner
- [Member](../../users.md#member): sets a routine for themselves, does the routines set for them, and sees only the routines that concern them
- [Minor](../../users.md#minor): a member here in every way. This module makes no distinction for a minor

A [guardian](../../users.md#guardian) is not an actor in this module. Guardianship reaches no routine, as it reaches no task.

## Responsibilities

- What a routine is, and what it holds: the work, its period, its time slot, its schedule and who does it
- Showing a routine's future occurrences on the calendar
- Turning an occurrence into a task, and when
- What happens to an occurrence nobody did
- Who the executor of an occurrence is, including a rotation that moves turn by turn
- Who can set a routine, change it, pause it and end it
- What happens to a routine when a member on it leaves the household
- Who can see which routines

## Out of scope

- Everything an occurrence does once it is a task. The [tasks module](../tasks/overview.md) owns it. This module adds no task state and changes no task rule
- Changing a single future occurrence, such as skipping one Tuesday. A routine is changed as a whole. Not specified yet
- Reminders and notifications. Nothing here says the household is told anything
- Scoring and points. The product has none

## Related modules

- [Tasks](../tasks/overview.md): a routine makes tasks, and the tasks module governs every one of them from the moment it exists
- [Household](../household/overview.md): a routine belongs to one household, and everybody it names is a member of it

## Use cases

See [use-cases/index.md](use-cases/index.md).

## Business rules

See [rules.md](rules.md).
