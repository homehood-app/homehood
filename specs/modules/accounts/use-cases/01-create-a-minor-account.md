---
status: draft
updated: 2026-12-19
superseded-by:
---

# Create a minor account

As a person with a full account, I want to make an account for a child so that they can take part in their household's work.

**Actors:** [Guardian](../../../users.md#guardian)

## Pre-conditions

- The actor holds a full account

## Main flow

1. The actor gives the child's name, and a picture if they want to.
2. The system creates the minor account.
3. The system makes the actor its guardian.
4. The system offers to connect the child's first device. See [Connect a device to a minor account](02-connect-a-device-to-a-minor-account.md).

## Alternative flows

### The actor wants the child in a household

1. Making the account does not put the child in any household.
2. If the actor has organizer authority in the household, they add the child directly. See [Add your child to a household](../../household/use-cases/06-add-your-child-to-a-household.md).
3. Otherwise, somebody with organizer authority there creates an invitation, and the actor uses it for the child. See [Use an invitation](../../household/use-cases/05-use-an-invitation.md).

### The actor connects no device now

1. The account exists without one. The guardian connects one later.

## Exception flows

### The name is empty

1. The system refuses and asks for a name.
2. No account is created.

### The actor holds a minor account

1. The system refuses. A minor account cannot be a guardian.
2. No account is created.

## Post-conditions

- The minor account exists, with a name and, if given, a picture
- The actor is its guardian
- The account belongs to no household

## Applied business rules

- [Every minor account has exactly one guardian](../rules.md#every-minor-account-has-exactly-one-guardian): the maker is the guardian from the first moment
- [A minor account holds a name and a picture](../rules.md#a-minor-account-holds-a-name-and-a-picture): nothing more is asked
