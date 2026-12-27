# Admin

**Admin** in the home menu opens the panel, at `/admin`. For everyone who isn't an admin, that address doesn't exist. On a narrow screen, the settings are behind one line at the top, such as "Invite only · Sign-in on".

## Roles

- **A super admin** is listed in `ADMIN_EMAILS` on the [server](self-hosting.md#settings), separated by commas. Restart the app after changing it.
- **An admin** was made one by a super admin: open **People**, choose the person, then **Make admin**.
- **A user** is everyone else.

| | Admin | Super admin |
| --- | --- | --- |
| Invite people, and read the audit log | yes | yes |
| Block, unblock and delete | users | users and admins |
| Make or remove an admin | | yes |
| Choose who can create an account | sees it | yes |
| Turn sign-in off, and choose exceptions | sees it | yes |

Nobody can act on a super admin or on themselves. Someone taken out of `ADMIN_EMAILS` gets back the role they had before. When an admin is removed, blocked or deleted, their invites keep working until they expire.

## Who can create an account

Floorfable is invite-only from the first start. A super admin can change that under **New accounts**:

| New accounts | Who can create an account |
| --- | --- |
| **Open** | Anyone |
| **Invite only** | People with an invite |
| **Closed** | Nobody, not even with an invite |

Super admins can always join. People who have an account sign in as before.

## Inviting someone

Open **Invites**, type an email address and choose **Send invite**. Floorfable emails a link that works once, within 24 hours. The person can join with any email address or sign-in service.

![What the person sees after opening the link](create-account.webp)

- **Copy link** gives you the link to send yourself, for example if the email couldn't be sent.
- **Send again** emails a new link for another 24 hours. The old one stops working.
- **Cancel** ends the invite right away.

An invite is used up once the person has joined. With an email address, that's when they confirm it, which has to happen before the invite ends. Until then the same link works again, so a mistyped address costs nothing.

![After signing up, the page says to check the email](check-email.webp)

If someone says their link doesn't work, the page behind it says why. **Send again** helps in most cases.

## Managing people

**People** lists everyone with a confirmed account. Search by email, or choose someone to see when they joined and were last here, how they sign in and who invited them. You see how many Fables they have, never the Fables.

**Cost** is what Claude charged for each person's readings this month, second looks and useless answers included. An answer that is used again costs nothing. The line above the list has the total for this month and the last, with accounts that were deleted since. Under **Sort by**, choose a cost to see who spent the most. Months begin at midnight UTC.

"1 call without a price" means that a call has no known price: it was cancelled, or it failed. Claude may have charged for it. A call that is still under way is only counted once it ends.

- **Block** signs someone out everywhere and keeps them out until you choose **Unblock**. Their Fables are kept.
- **Delete account** removes the account and its Fables for good, and asks you to type the address first. Their pictures and Claude's answers go with it, and the files about a day later. What the readings cost and what was used in Floorfable is kept without a name. The invite and the audit log keep the address. They can join again with a new account.

Someone who signs up but never confirms their address isn't in the list. That account is deleted 30 days after the last sign-up with the address.

People can't delete their own account yet. The privacy page tells them to write to support@floorfable.app from the address of their account.

**A block doesn't hold against `ADMIN_EMAILS`.** Whoever is added there can sign in again.

## Turning sign-in off

**Sign-in** is the switch for an emergency. It asks first, and says how many people are signed out.

| While sign-in is off | Signed out at once | Can sign in |
| --- | --- | --- |
| Super admins and exceptions | no | yes |
| Admins | yes | yes |
| Users | yes | no |

- **Nobody can join,** except super admins. Invites aren't used up, and work again if you turn sign-in on within their 24 hours.
- **No new reading starts.** One that Claude is working on is finished.
- **People who were working** keep their home on screen. Their changes are saved once they sign in again.
- **To make an exception,** open **People**, choose the person, then **Keep signed in during an emergency**. This works beforehand too.

## Backups

**Last good backup** says when the newest [backup](self-hosting.md#backups) that has everything was made. It's marked once it's older than 36 hours, because a night was missed, or if it's in the future, because a clock was wrong. **None** means that there's no good backup yet.

Nothing sends an alert. After a restore, it shows the backup before the one that was restored, until the next one is made.

## Audit log

It shows who joined, with which invite, and what admins did, newest first. Entries keep the addresses even after an account is deleted. The app can't change or delete them. What was done about one person is under **History** in their details, up to the newest 50 entries.
