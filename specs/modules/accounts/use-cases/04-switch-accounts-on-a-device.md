---
status: draft
updated: 2026-12-25
superseded-by:
---

# Switch accounts on a device

As a person sharing a device, I want to switch to my account so that what I do on the device is done by me.

**Actors:** [Member](../../../users.md#member), [Minor](../../../users.md#minor)

## Pre-conditions

- The device is signed in to at least one account

## Main flow

1. The person asks to switch accounts.
2. The system leaves the account in use and shows every account signed in on the device, including the one it left. Each one shows its name, its picture if it has one, and its email address. A minor account has no email address, and is shown as a minor account.
3. The person picks one.
4. The system asks for the PIN of that account.
5. The person types it.
6. The system puts that account in use.

## Alternative flows

### The account has no PIN

1. The system puts the account in use at once.

### The person goes back to the account they left

1. The person picks it from the list, like any other account. If it has a PIN, the system asks for it.

### The person forgot the PIN of a full account

1. The person gives the password of the account instead.
2. The system puts the account in use.

### The person adds another account

1. The person signs in or signs up, or a guardian connects a minor account. See [Sign in](02-sign-in.md), [Sign up](01-sign-up.md) and [Connect a device to a minor account](08-connect-a-device-to-a-minor-account.md).
2. The other accounts stay signed in.

## Exception flows

### The PIN is wrong

1. The system refuses and asks again.
2. No account is in use until the person opens one.

### The PIN of a full account is wrong 5 times in a row

1. The system stops accepting the PIN and asks for the password.
2. No account is in use until the person opens one.

### The PIN of a minor account is wrong 5 times in a row

1. The system refuses to open the account on that device for 5 minutes.
2. No account is in use until the person opens one.

## Post-conditions

- The chosen account is in use
- The other accounts stay signed in on the device

## Applied business rules

- [A device can be signed in to several accounts](../rules.md#a-device-can-be-signed-in-to-several-accounts): at most one account is in use at a time
- [A PIN protects an account on one device](../rules.md#a-pin-protects-an-account-on-one-device): when the PIN is asked for, and what happens when it is wrong
