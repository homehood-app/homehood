---
status: draft
updated: 2026-12-24
superseded-by:
---

# Confirm an email address

As a person whose email address was never confirmed, I want to confirm it so that Homehood knows the address is mine.

**Actors:** [Member](../../../users.md#member)

## Pre-conditions

- The installation asks for confirmation
- The person is signed in to their full account
- The email address of the account is unconfirmed, because it was given while confirmation was off

## Main flow

1. The system shows a notice that the email address is not confirmed.
2. The person asks to confirm it.
3. The system sends a confirmation code to the address.
4. The person types the code.
5. The system confirms the address and stops showing the notice.

## Alternative flows

### The person does not confirm now

1. The account keeps working as before, and the notice stays.

### The code did not arrive

1. The person asks for a new code.
2. The system sends it. The previous one no longer works.

## Exception flows

### The code is wrong or expired

1. The system refuses and offers to send a new one.
2. The address stays unconfirmed.

### The address is not the person's

1. The person cannot confirm it, and it stays unconfirmed. How a person changes their email address is not specified yet.

## Post-conditions

- The email address is confirmed
- Nothing else about the account changed

## Applied business rules

- [An email address is confirmed where the installation asks for it](../rules.md#an-email-address-is-confirmed-where-the-installation-asks-for-it): why an account can have an unconfirmed address, and what it can still do
