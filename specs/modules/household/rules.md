# Household: Business Rules

## Authority over members runs owner, organizer, member

- The owner can act on any member
- An organizer can act on any member who is neither the owner nor another organizer
- A member can act on nobody but themselves
- A minor holds the member role, so a minor can act on nobody, and cannot act on themselves either, because a minor cannot leave. Their guardian acts on their membership instead, and on nothing else in the household

**Organizer authority** is the shorthand for "an organizer or the owner". The owner does everything an organizer does, so a household always has at least one member with organizer authority.

This rule is about acting on *people*. Asking another member for work is not acting on them. See [Any member can request work from any member](../tasks/rules.md#any-member-can-request-work-from-any-member).

## A minor is a member and stays a member

Minor is what the account is, not what the person may do.

- A minor holds the member role in every household they belong to
- A minor cannot be promoted to organizer
- A minor cannot receive ownership of the household, and cannot create one
- A minor's role never changes while the account is a minor account, and nothing about it depends on an age. A minor account becomes a full account only by its guardian's decision, outside this module. See [A minor account becomes a full account once](../accounts/rules.md#a-minor-account-becomes-a-full-account-once)
- Apart from the points above, this module makes no distinction: everything a member sees, a minor sees, and everything a member may do, a minor may do

## A minor's memberships are their guardian's to decide

A minor belongs where their guardian puts them, and leaves when the household or the guardian says so.

- A minor can be a member of any number of households, like anybody else. A child of separated parents belongs to both homes
- A minor does not use an invitation. Their guardian uses it for them, or adds them directly where the guardian has organizer authority. See [Use an invitation](use-cases/05-use-an-invitation.md) and [Add your child to a household](use-cases/06-add-your-child-to-a-household.md)
- A minor cannot leave a household. Two people can take them out: a member with organizer authority in that household, and the minor's guardian. See [Remove a member](use-cases/09-remove-a-member.md)
- A minor account does not end when a membership does. It survives removal, and it survives the deletion of a household. Only its guardian ends it. See [Only the guardian ends a minor account](../accounts/rules.md#only-the-guardian-ends-a-minor-account)
- A minor account can belong to no household at all and still exist. Its guardian holds it
- A guardian who stops being a member of a household does not take their minor out of it. The two memberships are separate, and a guardian who wants the child out removes them
- The record of what a minor did stays whole. [A former member stays on what they left behind](#a-former-member-stays-on-what-they-left-behind) holds for a minor like anybody else

## Only the owner changes the household itself

- Only the owner edits the household data
- Only the owner changes a member's role
- Only the owner hands ownership to another member
- Only the owner deletes the household

## The owner and the organizers decide who belongs

- A member with organizer authority can create an invitation
- A member with organizer authority can revoke a pending invitation, whoever created it
- An organizer cannot remove the owner, and cannot remove another organizer

## Membership starts with an invitation

One door in, with one exception for a guardian bringing in their own child.

- An invitation is a link, created by a member with organizer authority. It is not addressed to anybody, it brings in exactly one person, once, and it expires 7 days after it is created
- A person with a full account becomes a member by using an invitation
- A guardian can use an invitation for a minor account they hold instead of for themselves. The guardian does not become a member by doing so
- A minor account cannot use an invitation itself
- **The exception:** a guardian with organizer authority in a household can add a minor account they hold to it directly, without an invitation
- Making a minor account does not put it into a household. See [Create a minor account](../accounts/use-cases/07-create-a-minor-account.md)
- Nobody can be found in the product to be invited, a child least of all. The household sends the invitation to the person, or to the child's guardian, by its own means

## A household has exactly one owner, always

- The owner cannot leave or be removed while they are the owner
- To leave, the owner hands ownership to another member first, or deletes the household

## A former member stays on what they left behind

Leaving a household does not rewrite the past.

- A task keeps its requester and its executor after one of them leaves. A closed or archived task is a record of what happened, and it stays whole
- A comment keeps its author after they leave
- A former member sees none of it. They are outside the boundary
- What happens to a former member's `Open` and `Started` tasks belongs to the tasks module. See [An unresolved task is a task with a former member on it](../tasks/rules.md#an-unresolved-task-is-a-task-with-a-former-member-on-it)

## A household is a closed boundary

- A person who is not a member of a household cannot see or change anything inside it
- Any account can be a member of any number of households at the same time. A minor is no exception
- A guardian is no exception either. A guardian who is not a member of a household sees nothing inside it, not even of the minor they hold: not their tasks, not the other members, not who the owner is. They see the household's name and that the minor is a member of it, because otherwise they could not tell one of the child's homes from another. Nothing more than that
- Taking a minor out of a household is not seeing into it. A guardian can remove their minor from a household they cannot see. See [Remove a member](use-cases/09-remove-a-member.md)
