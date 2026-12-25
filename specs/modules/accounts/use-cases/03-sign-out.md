---
status: draft
updated: 2026-12-25
superseded-by:
---

# Sign out

As a person with an account, I want to sign out of it on a device so that nobody can reach my account there.

**Actors:** [Member](../../../users.md#member), [Minor](../../../users.md#minor)

## Pre-conditions

- The account is signed in on the device and in use

## Main flow

1. The person asks to sign out of the device they are using.
2. The system signs the account out of that device.

## Alternative flows

### The account is a minor account

1. The system warns that only the guardian can connect the device again.
2. The child confirms.
3. The system signs the account out of that device. The guardian connects it again when the child needs it. See [Connect a device to a minor account](08-connect-a-device-to-a-minor-account.md).

### Other accounts are signed in on the device

1. They stay signed in.
2. The person chooses which one to use. See [Switch accounts on a device](04-switch-accounts-on-a-device.md).

### The person signs out another device

1. The person holds a full account, and opens the list of devices signed in to it. Each one shows when it was last used.
2. The person signs one of them out, for example a phone they lost.
3. The system signs the account out of that device. The device they are using stays signed in.

### The person signs out every device

1. The person holds a full account, and asks to sign out of every device.
2. The system signs the account out of all of them, including the one they are using.

## Exception flows

### The child does not confirm

1. The account stays signed in on the device.
2. Nothing changes.

## Post-conditions

- The device that was signed out no longer reaches the account
- The account has no PIN on that device
- Every device that was not signed out stays signed in to the account
- Every other account on the device stays signed in
- Nothing else about the account changed

## Applied business rules

- [The holder of a full account manages its devices](../rules.md#the-holder-of-a-full-account-manages-its-devices): the person sees every device and can sign out any of them, or all at once
- [A guardian connects the child's devices](../rules.md#a-guardian-connects-the-childs-devices): only the guardian can connect the device again
- [A device can be signed in to several accounts](../rules.md#a-device-can-be-signed-in-to-several-accounts): the other accounts stay signed in
