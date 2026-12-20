---
status: draft
updated: 2026-10-07
superseded-by:
---

# Create a household

As a person, I want to create a household so that I can start coordinating a home's routine.

**Actors:** [Owner](../../../users.md#owner)

## Pre-conditions

- The person holds a full account

## Main flow

1. The person gives the household a name.
2. The system creates the household.
3. The system makes the person a member of it, and its owner.

## Alternative flows

None. A person who already belongs to one or more households creates another the same way, and belongs to all of them.

## Exception flows

### The name is empty

1. The system refuses and asks for a name.
2. No household is created.

### The person holds a minor account

1. The system refuses. A minor cannot hold the owner role, and creating a household makes you its owner.
2. No household is created. A minor joins a household when their guardian uses an invitation for them, or adds them directly. See [Use an invitation](05-use-an-invitation.md).

## Post-conditions

- The household exists
- The person is its only member, and its owner
- The household has no tasks

## Applied business rules

- [A household has exactly one owner, always](../rules.md#a-household-has-exactly-one-owner-always): the creator becomes the owner, so the rule holds from the first moment
- [A household is a closed boundary](../rules.md#a-household-is-a-closed-boundary): belonging to one household never blocks belonging to another, for anybody
- [A minor is a member and stays a member](../rules.md#a-minor-is-a-member-and-stays-a-member): a minor cannot hold the owner role, so a minor cannot start a household
