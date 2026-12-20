---
status: draft
updated: 2026-12-19
superseded-by:
---

# Invite a person

As the owner or an organizer, I want to create an invitation and send it to somebody so that they can join the household.

**Actors:** [Owner](../../../users.md#owner), [Organizer](../../../users.md#organizer)

## Pre-conditions

- The household exists
- The actor is its owner or one of its organizers

## Main flow

1. The actor asks for a new invitation.
2. The system creates an invitation in state `Pending`, as a link.
3. The actor sends the link to the person, by whatever means they like: a message, a chat, in person.
4. The person uses it. See [Use an invitation](05-use-an-invitation.md).

## Alternative flows

### The invitation is for a child

1. The actor sends the link to the child's guardian, not to the child.
2. The guardian uses it for the child. A child of separated parents joins the second home this way: one parent creates the invitation and sends it to the other.
3. Nobody has to find the child in the product. The household only needs to know who the guardian is, which it learns the ordinary way: by asking the family.

### The child has no account yet

1. There is nothing to use the invitation for. Somebody makes the child a minor account first, and becomes its guardian. See [Create a minor account](../../accounts/use-cases/01-create-a-minor-account.md).

### The actor is the child's guardian

1. They do not need an invitation. They add the child directly. See [Add your child to a household](06-add-your-child-to-a-household.md).

### The actor wants to invite several people

1. They create one invitation for each. An invitation brings in one person.

## Exception flows

### The actor is a plain member

1. The system refuses.
2. No invitation is created.

## Post-conditions

- An invitation to this household exists in state `Pending`, and works for one person, once
- Nobody is a member because of it yet
- The owner and every organizer see every invitation to the household, its state, and who used it. A plain member sees none of them

## Applied business rules

- [The owner and the organizers decide who belongs](../rules.md#the-owner-and-the-organizers-decide-who-belongs): a plain member cannot invite
- [Membership starts with an invitation](../rules.md#membership-starts-with-an-invitation): an invitation is how a person comes in
