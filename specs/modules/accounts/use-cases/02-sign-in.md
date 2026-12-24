---
status: draft
updated: 2026-12-24
superseded-by:
---

# Sign in

As a person with a full account, I want to sign in on a device so that I can use Homehood on it.

**Actors:** [Member](../../../users.md#member)

## Pre-conditions

- The person holds a full account

## Main flow

1. The person gives their email address and their password.
2. The system signs the device in to the account.
3. The person sees every household they belong to.

## Alternative flows

### The device is already signed in to other accounts

1. The other accounts stay signed in on the device.
2. The system puts the account in use.
3. The system tells each account that has no PIN, the next time that account is in use, that the device is shared and that a PIN is recommended. See [Set a PIN on a device](05-set-a-pin-on-a-device.md).

### The person came from an invitation

1. The person opened an invitation link on a device that is not signed in to their account.
2. They sign in as in the main flow. Signing in does not use the invitation.
3. The system brings them back to the invitation, and they decide whether to use it. See [Use an invitation](../../household/use-cases/05-use-an-invitation.md).

### The person is already signed in on other devices

1. Nothing changes on them. An account can be signed in on any number of devices.

## Exception flows

### The email address or the password is wrong

1. The system refuses and says that the email address or the password is wrong. It does not say which one.
2. The device is not signed in.

## Post-conditions

- The device is signed in to the account, and stays signed in until it is signed out
- The person sees it among the devices signed in to their account

## Applied business rules

- [A full account is reached with an email address and a password](../rules.md#a-full-account-is-reached-with-an-email-address-and-a-password): what signing in takes, and what a refusal says
- [A device can be signed in to several accounts](../rules.md#a-device-can-be-signed-in-to-several-accounts): the other accounts stay signed in
- [A PIN protects an account on one device](../rules.md#a-pin-protects-an-account-on-one-device): when a PIN is recommended
