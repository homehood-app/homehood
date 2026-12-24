---
status: draft
updated: 2026-12-24
superseded-by:
---

# Connect a device to a minor account

As the guardian of a minor account, I want to connect a device to it so that the child can use Homehood on that device without an email address or a password.

**Actors:** [Guardian](../../../users.md#guardian), [Minor](../../../users.md#minor)

## Pre-conditions

- The minor account exists
- The actor is its guardian

## Main flow

1. The guardian asks to connect a device to the minor account.
2. The system creates a connection code and shows it to the guardian, as something a device can scan and as a short code.
3. On the child's device, the app reads the code, scanned or typed.
4. The system signs the device in to the minor account. The code cannot be used again.
5. The guardian sees the device in the account's list of connected devices.

## Alternative flows

### The device is far away

1. The guardian sends the short code in a message to somebody with the device, for example the child's other parent.
2. That person types it on the device before it expires. The rest is the same.

### The device is already signed in to other accounts

1. The other accounts stay signed in on the device.
2. The system puts the minor account in use.
3. The system tells each account that has no PIN, the next time that account is in use, that the device is shared and that a PIN is recommended. See [Set a PIN on a device](05-set-a-pin-on-a-device.md).

## Exception flows

### The code expired or was already used

1. The system refuses and says the code no longer works.
2. The guardian creates a new one.

### The actor is not the guardian

1. The system refuses. Only the guardian connects a device to a minor account: not an owner, not an organizer, not the child.
2. Nothing changes.

## Post-conditions

- The device is signed in to the minor account, and stays signed in until the guardian disconnects it or the child signs out
- The guardian sees it among the account's connected devices
- The child sees every household they belong to on that device

## Applied business rules

- [A guardian connects the child's devices](../rules.md#a-guardian-connects-the-childs-devices): how a child reaches their account
- [A device can be signed in to several accounts](../rules.md#a-device-can-be-signed-in-to-several-accounts): the other accounts stay signed in
- [A PIN protects an account on one device](../rules.md#a-pin-protects-an-account-on-one-device): when a PIN is recommended
