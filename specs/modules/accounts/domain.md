# Accounts: Domain

Concepts specific to this module. **Account**, its two kinds, **Minor** and **Guardian** are defined in the shared [domain](../../domain.md), because the household module needs them too.

## Guardianship

The relationship between one guardian and one minor account. It is what this module governs.

Guardianship exists for the whole life of a minor account and never lapses. It begins when the account is made, and it ends in exactly three ways:

| How it ends | What is left |
| --- | --- |
| Handed to another full account | The same minor account, a different guardian |
| The minor account becomes a full account | No minor account, and nobody responsible for the person but themselves |
| The minor account is deleted | Nothing |

There is no fourth way. A guardian cannot resign, because that would leave a child's account with nobody answering for it, the same gap as a household with no owner.

Guardianship is not a role and not a membership. It says nothing about where either account belongs.

## Confirmation code

A short code sent to an email address to prove that it belongs to the person who gave it. The person types it on the device they are using.

A confirmation code is used once and expires 15 minutes after it is sent. It exists only in an installation that asks for confirmation.

## Connected device

A device that is signed in to a minor account. It is how a child reaches their account: a child has no email address and no password. Their guardian connects the device, and it stays signed in until the guardian disconnects it or the child signs out.

A minor account can have any number of connected devices: the child's own phone, a tablet at one parent's home, a computer at the other's.

## Connection code

A code the guardian creates to connect one device to a minor account. It is shown to the guardian as something a device can scan, and as a short code that can be typed or sent in a message.

A connection code connects one device, is used once, and expires a few minutes after it is created. It does nothing else: it opens no other account and grants no authority.

## PIN

Four digits that protect one account on one device. The person types it to open an account that is already signed in there. It is not a password and signs nobody in.
