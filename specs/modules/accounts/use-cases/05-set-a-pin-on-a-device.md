---
status: draft
updated: 2026-12-25
superseded-by:
---

# Set a PIN on a device

As a person sharing a device, I want a PIN on my account there so that nobody else uses it.

**Actors:** [Member](../../../users.md#member), [Minor](../../../users.md#minor), [Guardian](../../../users.md#guardian)

## Pre-conditions

- The account is signed in on the device and in use

## Main flow

1. The person asks to turn on a PIN, or accepts the recommendation the system shows on a shared device.
2. The person types 4 digits, twice.
3. The system turns the PIN on for that account on that device.

## Alternative flows

### The person ignores the warning

1. Nothing changes. The person can turn on a PIN later.
2. The system does not show the warning again for that account on that device.

### The person changes the PIN or turns it off

1. The system asks for the current PIN. The holder of a full account can give the password instead.
2. The person types a new PIN twice, or turns the PIN off.

### The guardian removes the PIN of a minor account

1. The guardian opens the account's connected devices, on their own account.
2. The guardian removes the PIN from one of them.
3. The minor account opens on that device without a PIN.

## Exception flows

### The PIN does not have 4 digits

1. The system refuses and asks for 4 digits.
2. The PIN is not turned on or changed.

### The two entries differ

1. The system refuses and asks for both again.
2. The PIN is not turned on or changed.

## Post-conditions

- The PIN protects that account on that device, and on no other

## Applied business rules

- [A PIN protects an account on one device](../rules.md#a-pin-protects-an-account-on-one-device): who sets it, when it is asked for, and who can remove it
- [A device can be signed in to several accounts](../rules.md#a-device-can-be-signed-in-to-several-accounts): a PIN is recommended when there is more than one
