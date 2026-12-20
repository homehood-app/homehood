---
status: draft
updated: 2026-12-19
superseded-by:
---

# Finish becoming a full account

As a child whose guardian asked for my account to become a full account, I want to give it an email address and a password so that I hold my own account and keep everything I did.

**Actors:** [Minor](../../../users.md#minor)

## Pre-conditions

- The minor account exists
- Its guardian asked for it to become a full account, and did not withdraw the request
- The child is signed in to it on a connected device

## Main flow

1. The child gives an email address and a password.
2. The system makes the account a full account.
3. The account has no guardian. Every household it belongs to, every task it is on and every comment it wrote is untouched.
4. The former guardian is told that the account is now a full account.

## Alternative flows

### The household wants the new full account to run things

1. Becoming a full account is not a promotion. The person is still a plain member of each household.
2. The owner of a household promotes them to organizer afterwards, if they want to. See [Change a member's role](../../household/use-cases/07-change-a-members-role.md).

## Exception flows

### The email address already belongs to another account

1. The system refuses and asks for another one.
2. The account stays a minor account, and the request keeps waiting.

### The guardian did not ask

1. The child cannot start this. The system does not offer it.
2. Nothing changes.

## Post-conditions

- The account is a full account, and has no guardian
- It is the same account. Its memberships, its roles, its tasks and its comments are all unchanged and still name the same person
- The devices that were connected stay signed in, and its holder now manages them
- The former guardian decides nothing about it and sees nothing of it
- The account can now use an invitation, leave a household, hold any role, and become the guardian of a minor account
- No account can turn it back into a minor account

## Applied business rules

- [A minor account becomes a full account once](../rules.md#a-minor-account-becomes-a-full-account-once): what survives, and that it goes one way
- [Every minor account has exactly one guardian](../rules.md#every-minor-account-has-exactly-one-guardian): this is one of the three ways guardianship ends
- [A minor is a member and stays a member](../../household/rules.md#a-minor-is-a-member-and-stays-a-member): the role does not change here. The account changes kind, not rank
