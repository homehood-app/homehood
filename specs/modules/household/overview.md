# Household

The household itself: what it is, who belongs to it, and who may act on whom inside it.

This module owns the boundary every other module depends on. A task, a comment and an invitation are all inside exactly one household, and a person who is not a member of that household cannot reach any of them.

## Actors

- [Owner](../../users.md#owner): holds the household, and is the only member who can change it
- [Organizer](../../users.md#organizer): runs the household's day-to-day membership
- [Member](../../users.md#member): belongs to the household
- [Minor](../../users.md#minor): a child who is a member here. A member who did not choose to join and cannot leave or be promoted
- [Guardian](../../users.md#guardian): the account responsible for a minor. Not a member by being one. Uses the invitation that brings the child in, or adds the child directly where they have organizer authority, and can take them out again

## Responsibilities

- Creating a household, editing it and deleting it
- Who holds the household, and handing that on
- Inviting a person, revoking an invitation, and using one
- A guardian adding their child to a household directly
- Changing a member's role
- Removing a member, and leaving on your own
- What a minor can and cannot do inside the household, and who takes a minor out of it

## Out of scope

- Everything about the household's work, including what happens to a former member's tasks. See the [tasks module](../tasks/overview.md). A minor's authority over the work is a member's, in full.
- The life of an account: the two kinds, guardianship, becoming a full account, and deletion. See the [accounts module](../accounts/overview.md). A household grants and ends a membership; it decides nothing about the account behind it, not even a child's.
- How a minor account is created, and how a child reaches it. See the [accounts module](../accounts/overview.md).

## Related modules

- [Tasks](../tasks/overview.md): every task belongs to a household, and its requester and executor are members of it
- [Accounts](../accounts/overview.md): a membership belongs to an account. For a minor, the guardian brings the child in and can end the membership from outside

## Use cases

See [use-cases/index.md](use-cases/index.md).

## Business rules

See [rules.md](rules.md).
