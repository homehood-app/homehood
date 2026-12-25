# Accounts: Business Rules

## A person signs up for a full account themselves

- Signing up takes a name, an email address and a password. All three are required
- Nobody signs up for somebody else. The only other way a full account comes to exist is a minor account becoming one. See [A minor account becomes a full account once](#a-minor-account-becomes-a-full-account-once)
- An email address is on one account at most. Capital letters make no difference: `Ana@example.com` and `ana@example.com` are the same address
- A password has at least 8 characters. Any character is allowed, and no kind of character is required
- The rules for the email address and the password also hold for the ones a child gives to finish becoming a full account. See [Finish becoming a full account](use-cases/12-finish-becoming-a-full-account.md)
- Signing up does not put the person in any household, and does not use an invitation

## An email address is confirmed where the installation asks for it

- Sending email is optional for an installation, and so is asking for confirmation. An installation that sends no email cannot ask for confirmation. One that sends email asks for it unless whoever runs it turns it off
- Where confirmation is on, a full account comes to exist only after the person confirms the email address with a confirmation code. Until then there is no account, and the address is not taken
- Where confirmation is off, the account exists as soon as the person signs up, and its email address is unconfirmed
- An account with an unconfirmed address works in full, and receives email
- When confirmation is turned on later, an account with an unconfirmed address keeps working. It shows a notice that the address is not confirmed, with the option to confirm it, until the person does. See [Confirm an email address](use-cases/06-confirm-an-email-address.md)
- A confirmation code is used once and expires 15 minutes after it is sent. Asking for a new one makes the previous one stop working
- Where confirmation is on, a child who finishes becoming a full account confirms the address the same way as a person who signs up. Until then the account stays a minor account

## A full account is reached with an email address and a password

- The holder signs in with the email address and the password of the account. See [Sign in](use-cases/02-sign-in.md)
- When either one is wrong, the product refuses without saying which one, and without saying whether an account with that email address exists
- An account can be signed in on any number of devices
- A device stays signed in until it is signed out
- A minor account is never reached this way, because it holds no email address and no password

## A device can be signed in to several accounts

- A device can be signed in to any number of accounts, full and minor
- At most one account is in use at a time, and everything done on the device is done by that account
- Asking to switch accounts leaves the account in use. To go back to it, the person picks it again, and gives its PIN if it has one
- Anybody holding the device can switch to another account that is signed in on it. An account with a PIN on that device asks for the PIN first. See [Switch accounts on a device](use-cases/04-switch-accounts-on-a-device.md)
- Signing one account out leaves the others signed in

## A PIN protects an account on one device

- A PIN is optional and has 4 digits. It belongs to one account on one device, and does nothing on any other device
- The holder of the account turns it on, changes it and turns it off while using the account on that device. A minor does so for their own account. See [Set a PIN on a device](use-cases/05-set-a-pin-on-a-device.md)
- When a device has more than one account, the system tells each one that has no PIN, the next time that account is in use, that the device is shared, that anybody holding it can use the account, and that a PIN is recommended. The person can ignore it, and the system does not tell them again for that account on that device
- An account with a PIN asks for it when somebody switches to the account, when Homehood is opened, and after 5 minutes without use
- A PIN never signs a device in
- The holder of a full account can give the password instead of the PIN. After 5 wrong PINs in a row, only the password works
- After 5 wrong PINs in a row, a minor account cannot be opened on that device for 5 minutes
- A guardian can remove the PIN of a minor account they hold from any of its connected devices. They cannot see it
- Signing an account out of a device removes its PIN there
- When a minor account becomes a full account, its PINs stay

## The holder of a full account manages its devices

- The holder sees every device signed in to their account, and when each one was last used
- The holder can sign out any of them at any time, including the one they are using. See [Sign out](use-cases/03-sign-out.md)
- The holder can sign out all of them at once, including the one they are using
- Nobody else sees these devices or signs them out. No household role can

## Every minor account has exactly one guardian

A minor account is never unheld, and never held by two.

- Every minor account has exactly one guardian, from the moment it exists
- A guardian is a full account. A minor account cannot be a guardian
- One guardian can hold several minor accounts. A household with three children has three accounts and one person answering for them
- Guardianship moves only by being handed to another full account, and the new guardian must accept it. See [Transfer guardianship](use-cases/10-transfer-guardianship.md)
- A guardian cannot resign, and cannot be removed by anybody. To stop being a guardian they hand the account on, make it a full account, or delete it
- A guardian's own account cannot end while they hold a minor account. They deal with every minor account they hold first. How a full account is deleted is not specified yet
- The guardian does not have to be a member of any household the minor belongs to, and never has to be

## A minor account holds a name and a picture

What the product knows about a child, and no more.

- A minor account holds a **name**, required, and a **picture**, optional
- It holds no email address and no password. Those are what a full account holds
- It holds **no date of birth**, and neither does any other account. The product holds no age for anybody, and no rule depends on one
- The guardian gives the name when they make the account, and the guardian changes the name and the picture afterwards
- The child can change their own picture, and nothing else. They cannot change their own name, because the household knows whose work a task is by the name
- A name is not an identifier. Two accounts can carry the same name. Nobody can find a child in the product by their name, or by anything else

## A guardian connects the child's devices

A child reaches their account on a device their guardian connected. The child types nothing to sign in.

- A guardian connects a device by creating a connection code and using it on that device. See [Connect a device to a minor account](use-cases/08-connect-a-device-to-a-minor-account.md)
- A connection code connects one device, is used once, and expires a few minutes after it is created
- A connected device stays signed in to the minor account until the guardian disconnects it or the child signs out
- A minor account can have any number of connected devices
- The guardian sees every device connected to the account, and when each one was last used
- The guardian can disconnect any of them at any time. See [Disconnect a device from a minor account](use-cases/09-disconnect-a-device-from-a-minor-account.md)
- Only the guardian connects a device. No household role can, and neither can the child
- The child can sign out of the device they are using. The system warns first that only the guardian can connect it again. See [Sign out](use-cases/03-sign-out.md)
- Nobody else signs out or disconnects a child's device. No household role can
- The connection belongs to the account, not to a household. A connected device shows the child every household they belong to

## A guardian decides the account, not the household

Guardianship is authority over one account. It is not authority inside a home, and it does not reach the work.

- A guardian uses an invitation to bring the minor they hold into a household. See [Use an invitation](../household/use-cases/05-use-an-invitation.md)
- A guardian with organizer authority in a household can add the minor they hold to it directly. See [Add your child to a household](../household/use-cases/06-add-your-child-to-a-household.md)
- A guardian takes the minor out of any household they belong to. See [Remove a member](../household/use-cases/09-remove-a-member.md)
- A guardian sees which households the minor belongs to, and the name of each one
- A guardian sees nothing else inside a household they are not a member of: not the minor's tasks, not the other members, not who the owner is. See [A household is a closed boundary](../household/rules.md#a-household-is-a-closed-boundary)
- A guardian who **is** a member of a household sees what their own role lets them see, and no more. Being the guardian adds nothing
- A guardian cannot act on the minor's work anywhere: not create, not close, not archive, not delete, not comment
- A guardian cannot give the minor a role, or take one away. Role is the owner's, in the household

## A minor account becomes a full account once

This is how a child grows up without losing what they did.

- The guardian decides it. No household is asked, and no household can refuse
- It needs no age, because the product holds none. A guardian who thinks the child is ready is the whole test
- The guardian asks for it, and the child finishes it, signed in on a connected device. The child gives an email address that is on no other account, and a password. The guardian does not give either. See [Finish becoming a full account](use-cases/12-finish-becoming-a-full-account.md)
- The change is one way. A full account never becomes a minor account
- It is the same account afterwards, not a new one. Every membership, every task where the person is requester or executor, and every comment they wrote is untouched and still theirs
- The account keeps the member role in each household it belongs to. Becoming a full account is not a promotion, and the owner promotes it afterwards or not
- Afterwards the account has no guardian, and cannot be given one. The devices connected to it stay signed in, and from then on its holder manages them
- It is one of the three ways guardianship ends, and the only one the child takes part in

## Only the guardian ends a minor account

A minor account outlives any household it was ever in.

- Only the guardian deletes a minor account. See [Delete a minor account](use-cases/13-delete-a-minor-account.md)
- Being removed from a household does not end the account. The minor keeps every other membership, and keeps the account with none
- Deleting a household does not end the minor accounts that were in it
- Deleting a minor account ends every membership it holds and disconnects every device. Each household keeps the record of what the child did there, exactly as for any former member. See [A former member stays on what they left behind](../household/rules.md#a-former-member-stays-on-what-they-left-behind)
- A deleted minor account is not recoverable. A household that wants the child again needs a new minor account, and it is a new account with nothing on it
