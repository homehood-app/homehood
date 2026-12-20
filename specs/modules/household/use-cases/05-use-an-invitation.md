---
status: draft
updated: 2026-12-19
superseded-by:
---

# Use an invitation

As a person who received an invitation, I want to use it so that I, or a child I am the guardian of, join the household.

**Actors:** [Member](../../../users.md#member), [Guardian](../../../users.md#guardian)

## Pre-conditions

- An invitation to the household exists in state `Pending`
- The actor holds a full account

## Main flow

1. The actor opens the invitation link, signed in to their full account.
2. The system shows which household it is for.
3. The actor confirms.
4. The system makes the actor a member of the household, with the plain member role.
5. The system sets the invitation to `Used`. It cannot be used again.

## Alternative flows

### The actor is a guardian

1. The system asks who is joining: the actor, or one of the minor accounts they hold.
2. If the actor chooses a child, the system makes that minor account a member of the household, with the plain member role, and sets the invitation to `Used`.
3. The guardian does not become a member by doing this. If they were not a member before, they are not one now, and they see nothing inside it.
4. The child is not asked. A child does not choose which homes they live in.

### The actor does not want to join

1. They do not use it. Nothing is recorded, and the invitation stays `Pending` until it expires or is revoked.

### The person joining already belongs to other households

1. The system adds this membership to the others. Nothing is replaced.
2. This holds for a minor too. A child of separated parents belongs to both homes, and each one sees only its own work.

## Exception flows

### The invitation was already used, revoked or expired

1. The system refuses and says the invitation no longer works.
2. Nothing changes. The person asks the household for a new one.

### The person joining is already a member

1. The system refuses and says they already belong to the household.
2. Nothing changes, and the invitation stays `Pending`.

### The link is opened on a device connected to a minor account

1. The system refuses and says a guardian uses the invitation for the child.
2. Nothing changes.

### The household no longer exists

1. The system refuses and says the household is gone.
2. Nothing changes.

## Post-conditions

- The invitation is `Used`, and cannot be used again
- The person who joined is a member of the household, with the plain member role
- A minor who joined keeps every other household they belong to, and their guardian is unchanged
- The owner and every organizer see who used the invitation, and who joined

## Applied business rules

- [Membership starts with an invitation](../rules.md#membership-starts-with-an-invitation): using it is what makes a person a member
- [A minor's memberships are their guardian's to decide](../rules.md#a-minors-memberships-are-their-guardians-to-decide): the guardian uses it for the child, and the child is not asked
- [A household is a closed boundary](../rules.md#a-household-is-a-closed-boundary): bringing a child in leaves the guardian outside
