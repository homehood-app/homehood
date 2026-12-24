---
status: draft
updated: 2026-12-24
superseded-by:
---

# Sign up

As a person new to Homehood, I want to make an account for myself so that I can create a household or join one.

**Actors:** [Member](../../../users.md#member)

## Pre-conditions

- None

## Main flow

1. The person gives their name, an email address and a password.
2. The system sends a confirmation code to the email address, and says where it was sent.
3. The person types the code.
4. The system creates the full account.
5. The system signs the device in to it.

## Alternative flows

### The installation does not ask for confirmation

1. There is no code. The system creates the account as soon as the person gives a valid name, email address and password, and signs the device in to it.

### The code did not arrive

1. The person asks for a new code, or corrects the email address.
2. The system sends a new code. The previous one no longer works.

### The device is already signed in to other accounts

1. The other accounts stay signed in on the device.
2. The system puts the new account in use.
3. The system tells each account that has no PIN, the next time that account is in use, that the device is shared and that a PIN is recommended. See [Set a PIN on a device](05-set-a-pin-on-a-device.md).

### The person came from an invitation

1. The person opened an invitation link and has no account yet.
2. They sign up as in the main flow. Signing up does not use the invitation.
3. The system brings them back to the invitation, and they decide whether to use it. See [Use an invitation](../../household/use-cases/05-use-an-invitation.md).

## Exception flows

### The name is empty

1. The system refuses and asks for a name.
2. No account is created.

### The email address is not a valid one

1. The system refuses and asks for a valid email address.
2. No account is created.

### The email address already belongs to another account

1. The system refuses, says the address is already in use, and offers to sign in instead. See [Sign in](02-sign-in.md).
2. No account is created.

### The password is too short

1. The system refuses and says how long a password must be.
2. No account is created.

### The code is wrong or expired

1. The system refuses and offers to send a new one.
2. No account is created.

### Somebody else confirmed the same email address first

1. The system refuses, says the address is already in use, and offers to sign in instead.
2. No account is created.

### The person never confirms

1. No account is created. The email address is not taken, and anybody can sign up with it.

## Post-conditions

- The full account exists, with a name, an email address and a password
- Its email address is confirmed where the installation asks for confirmation, and unconfirmed where it does not
- The device is signed in to it
- The account belongs to no household

## Applied business rules

- [A person signs up for a full account themselves](../rules.md#a-person-signs-up-for-a-full-account-themselves): what is asked, and nothing more
- [An email address is confirmed where the installation asks for it](../rules.md#an-email-address-is-confirmed-where-the-installation-asks-for-it): when there is a code, and what happens without one
- [A device can be signed in to several accounts](../rules.md#a-device-can-be-signed-in-to-several-accounts): the other accounts stay signed in
- [A PIN protects an account on one device](../rules.md#a-pin-protects-an-account-on-one-device): when a PIN is recommended
