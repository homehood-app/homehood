# Domain

Core concepts and vocabulary shared across the product. Terms listed here have a specific meaning in Homehood that may differ from common usage.

Use these words. Do not introduce a synonym for a term that already exists here.

## Household

### Household

The group of people who share a home and coordinate their routine together. The household is the boundary of everything in Homehood: a task, an invitation and a membership all belong to exactly one household. A person can hold a membership in several, and each one shows them only its own home.

"Household" covers a family, a flat share, or any other group under one roof. We do not say "family" for this concept, even though families are the main audience.

A person can belong to several households at the same time. Nothing stops it, and a minor is no exception: a child of separated parents belongs to both homes.

### Member

A person who belongs to a household. A member joins by using an invitation. A minor is brought in by their guardian.

Every member holds exactly one role: owner, organizer or member. A minor always holds the member role.

### Former member

A person who was a member of a household and no longer is. A former member sees nothing of the household.

The household keeps them on what they left behind. A task they requested or executed still names them, and so does every comment they wrote. A record of what happened is not rewritten because somebody left.

### Owner

The role of the member who holds the household. Exactly one per household, and the household cannot exist without one. What an owner can do is in [users.md](users.md#owner).

### Organizer

The role of a member who runs the household's day-to-day on the owner's behalf. A household can have any number of organizers, including none. What an organizer can do is in [users.md](users.md#organizer).

### Invitation

A link, created by an owner or an organizer, that lets one person become a member of a household. It is not addressed to anybody: the household sends it to the person by its own means. A person is not a member until they use it.

A guardian can use an invitation for a child they are the guardian of, because a child does not choose which homes they live in.

## Accounts

### Account

What a person signs in with. An account exists outside any household: it is there before the first membership and it survives the last one.

There are two kinds. An account changes kind once, in one direction only.

| Kind | Who holds it | How it begins | Who is responsible for it |
| --- | --- | --- | --- |
| Full account | Anybody who signs themselves up | The person creates it themselves | Its own holder |
| Minor account | A child | A full account creates it for them | Its guardian |

A full account is the ordinary one. It belongs to the person who made it, it can be a member of any number of households, it can hold any role, and nobody else answers for it.

A minor account is made for a child, and needs no email address of its own. It can be a member of any number of households and always holds the member role in each one. It cannot choose where it belongs and cannot walk away: its **guardian** does both for it. The guardian makes it, and connects the child's devices to it: the child reaches their account on a connected device, and types nothing to sign in.

We do not say "user" for this. The person is a **member** of a household; the thing they sign in with is an **account**.

### Installation

One running copy of Homehood, with its own accounts and households. The hosted version is one installation, and every self-hosted copy is another.

Whoever runs an installation decides whether it sends email. Homehood works without it.

### Minor

A person who holds a minor account; in a family, a child. Minor is not a role: it is what the account is. In every household they belong to, a minor holds the member role. Nothing about a minor depends on an age, because the product holds none. What a minor can and cannot do is in [users.md](users.md#minor).

A flat share has no minors. A household with no children has none either.

### Guardian

The full account responsible for a minor account; in a family, a parent. Every minor account has exactly one guardian, never none, and one guardian can hold several minor accounts. A minor account cannot be a guardian.

Guardianship is a relationship between two accounts, outside every household. It is not a role. What a guardian can and cannot do is in [users.md](users.md#guardian).

## Work

### Task

One piece of the household's work. A task is the unit everything else attaches to: a comment belongs to a task, and responsibility is expressed by the two people attached to it.

The everyday word for a household task is "chore". In the spec we always say **task**.

### Time slot

When a task is meant to happen: a **start** and an **end**, each a date and a time. Every task has one, always. The end is after the start.

A task that is not `Closed` or `Archived` when its end passes is **late**. Late is not a state: the task is still `Open` or `Started`, and it shows as late until it ends.

### Requester

The member who asked for the task. The requester wants the work done, and is not necessarily the person who will do it.

### Executor

The member who will do the task. Exactly one per task.

The requester and the executor are often the same person. Someone who opens a task for themselves is both.

### Task state

A task is in exactly one state at a time:

| State | Meaning |
| --- | --- |
| Open | Asked for, not begun |
| Started | The executor is working on it |
| Closed | The work is finished |
| Archived | It was begun and will not be finished. Kept for what it holds |

`Archived` does not mean "tidied away". It is the end of a task that was started and then stopped, because it was canceled or is no longer needed. We keep it instead of deleting it because by then it carries history: comments, who started it, and when.

A task that was never started and is no longer needed is deleted, not archived. There is nothing in it worth keeping.

Deleting a task removes it. Deleting is not a state.

Which transitions are allowed, and who may make them, belongs in the module that owns tasks, not here.

### Routine

The recurring part of a household's work: the tasks that come back every day or every week, rather than once.

A routine is a standing instruction that makes one task each time the work comes round, like a recurring event in a calendar. How it works is in the [routines module](modules/routines/overview.md).
