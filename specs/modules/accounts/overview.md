# Accounts

The account itself: what kinds there are, who is responsible for one, how a person reaches it, and what happens to it over a life.

An account is not a household concept. It exists before the first household and after the last one, and the same account can be a member of several households at once. That is why this module exists separately from the [household module](../household/overview.md): the household owns who belongs to it, and this module owns the thing that belongs.

The module covers **both kinds of account**, full and minor, for the whole of their lives. The minor-account half is written. Of the full-account half, what is written is how a person signs up, signs in, signs out, switches accounts on a device, sets a PIN and confirms their email address. The list below says which pieces are missing rather than leaving a reader to guess.

## Actors

- [Member](../../users.md#member): anybody holding a full account. Signs themselves up, holds their own account, and answers for nobody else
- [Guardian](../../users.md#guardian): the one full account responsible for a minor account. Makes it, connects the child's devices to it, decides where it belongs, when it becomes a full account, and when it ends
- [Minor](../../users.md#minor): the child whose account it is. Does a member's work in every household, and decides almost nothing about the account

## Responsibilities

- The two kinds of account, and the one change of kind that is possible
- Creating an account, of either kind, and reaching it
- What an account holds about the person, and who can change it
- Ending an account, of either kind
- Guardianship: that every minor account has exactly one guardian, and how guardianship moves
- Making a minor account a full account, and what survives it
- What a guardian can see and do, and what guardianship does not give them

## Owned here, not specified yet

These are this module's to answer. Nothing below is settled, and nothing below should be inferred from what is written.

- **Getting back into a full account after forgetting the password.**
- **What a full account holds besides the name, the email address and the password**, and how any of it changes.
- **Deleting a full account.** One part of it is already settled, because it touches guardianship: a guardian cannot leave a minor account behind. See [Every minor account has exactly one guardian](rules.md#every-minor-account-has-exactly-one-guardian).
- **Whether a deleted full account can come back.** A deleted minor account cannot.

## Out of scope

- **Membership of a household, and the authority that comes with it.** See the [household module](../household/overview.md). An invitation is a household act, even when a guardian uses it for their child.
- **The work.** See the [tasks module](../tasks/overview.md). Guardianship gives no authority over a task.

## Related modules

- [Household](../household/overview.md): a membership is a household's to grant. A guardian brings their minor in with an invitation, and can take them out again
- [Tasks](../tasks/overview.md): a minor's work is a member's work, and a guardian has no part in it

## Use cases

See [use-cases/index.md](use-cases/index.md).

## Business rules

See [rules.md](rules.md).
