---
status: draft
updated: 2026-12-19
superseded-by:
---

# Add your child to a household

As a guardian with organizer authority in a household, I want to add a child I am the guardian of directly so that they join without an invitation.

**Actors:** [Owner](../../../users.md#owner), [Organizer](../../../users.md#organizer), [Guardian](../../../users.md#guardian)

## Pre-conditions

- The household exists
- The actor has organizer authority in it
- The actor is the guardian of the minor account being added
- The minor account is not a member of the household

## Main flow

1. The actor chooses, among the minor accounts they hold, the one to add.
2. The system makes it a member of the household, with the plain member role.

## Alternative flows

### The actor is a guardian, but a plain member of the household

1. They cannot add the child directly. Somebody with organizer authority there creates an invitation, and the guardian uses it for the child. See [Use an invitation](05-use-an-invitation.md).

## Exception flows

### The minor account is already a member

1. The system refuses and says the child already belongs to the household.
2. Nothing changes.

### The actor is not the child's guardian

1. The system refuses. Organizer authority does not reach another person's child. Their guardian is who brings them in.
2. Nothing changes.

## Post-conditions

- The minor is a member of the household, with the plain member role
- The minor keeps every other household they belong to, and their guardian is unchanged

## Applied business rules

- [Membership starts with an invitation](../rules.md#membership-starts-with-an-invitation): this is the one exception
- [A minor's memberships are their guardian's to decide](../rules.md#a-minors-memberships-are-their-guardians-to-decide): only the guardian brings a child in
