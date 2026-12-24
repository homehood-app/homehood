---
status: draft
updated: 2026-12-24
superseded-by:
---

# Disconnect a device from a minor account

As the guardian of a minor account, I want to disconnect a device from it so that a device the child no longer uses cannot reach the account.

**Actors:** [Guardian](../../../users.md#guardian)

## Pre-conditions

- The minor account exists and has at least one connected device
- The actor is its guardian

## Main flow

1. The guardian opens the account's connected devices. Each one shows when it was last used.
2. The guardian disconnects one.
3. The system signs that device out of the minor account.

## Alternative flows

### The guardian disconnects every device

1. The account has no connected device. It still exists, and keeps every membership.
2. The guardian connects a new one when the child needs it. See [Connect a device to a minor account](08-connect-a-device-to-a-minor-account.md).

## Exception flows

### The actor is not the guardian

1. The system refuses. The child can only sign out of the device they are using. See [Sign out](03-sign-out.md).
2. Nothing changes.

## Post-conditions

- The device is no longer signed in to the minor account
- Nothing else about the account changed

## Applied business rules

- [A guardian connects the child's devices](../rules.md#a-guardian-connects-the-childs-devices): the guardian sees every connected device and can disconnect any of them
