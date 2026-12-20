# Household: Domain

Concepts specific to this module. The household, member, owner, organizer, minor and invitation themselves are defined in the shared [domain](../../domain.md).

## Invitation state

An invitation is in exactly one state at a time:

| State | Meaning |
| --- | --- |
| Pending | Created, and not used yet |
| Used | Somebody joined with it. It cannot be used again |
| Revoked | Withdrawn by the household before it was used |
| Expired | Not used in time |

Only a `Pending` invitation can be used or revoked. The other three states are final.

An invitation is a link. It is not addressed to anybody: the household sends it to a person by whatever means it likes, and it brings in exactly one person, once. A pending invitation expires 7 days after it is created.

## Household data

What the household holds about itself, apart from its members and their work: its name.

Only the owner changes it.
