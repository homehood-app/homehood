---
status: draft
updated: 2026-12-24
superseded-by:
---

# Switch accounts on a device

As a person sharing a device, I want to switch to my account so that what I do on the device is done by me.

**Actors:** [Member](../../../users.md#member), [Minor](../../../users.md#minor)

## Pre-conditions

- The device is signed in to more than one account

## Main flow

1. The person opens the list of accounts on the device. Each one shows its name, and its picture if it has one.
2. The person picks one.
3. The system asks for the PIN of that account.
4. The person types it.
5. The system puts that account in use.

## Alternative flows

### The account has no PIN

1. The system puts the account in use at once.

### The person forgot the PIN of a full account

1. The person gives the password of the account instead.
2. The system puts the account in use.

### The person adds another account

1. The person signs in or signs up, or a guardian connects a minor account. See [Sign in](02-sign-in.md), [Sign up](01-sign-up.md) and [Connect a device to a minor account](08-connect-a-device-to-a-minor-account.md).
2. The other accounts stay signed in.

## Exception flows

### The PIN is wrong

1. The system refuses and asks again.
2. The account that was in use stays in use.

### The PIN of a full account is wrong 5 times in a row

1. The system stops accepting the PIN and asks for the password.
2. The account that was in use stays in use.

### The PIN of a minor account is wrong 5 times in a row

1. The system refuses to open the account on that device for 5 minutes.
2. The account that was in use stays in use.

## Post-conditions

- The chosen account is in use
- The other accounts stay signed in on the device

## Applied business rules

- [A device can be signed in to several accounts](../rules.md#a-device-can-be-signed-in-to-several-accounts): one account is in use at a time
- [A PIN protects an account on one device](../rules.md#a-pin-protects-an-account-on-one-device): when the PIN is asked for, and what happens when it is wrong
