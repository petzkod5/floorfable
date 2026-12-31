# Admin

**Admin** at the top right of **Your Fables** opens the panel, at `/admin`. For everyone who isn't an admin, that address doesn't exist. On a narrow screen, the settings are behind one line at the top, such as "Invite only · Sign-in on".

## Roles

- **A super admin** is listed in `ADMIN_EMAILS` on the [server](self-hosting.md#settings), separated by commas. Restart the app after changing it.
- **An admin** was made one by a super admin: open **People**, choose the person, then **Make admin**.
- **A user** is everyone else.

| | Admin | Super admin |
| --- | --- | --- |
| Invite people, and read the audit log | yes | yes |
| Choose 3D models | yes | yes |
| Block, unblock and delete | users | users and admins |
| Make or remove an admin | | yes |
| Choose who can create an account | sees it | yes |
| Turn sign-in off, and choose exceptions | sees it | yes |
| Leave accounts out of Usage | sees it | users and admins |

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

**Cost** is what Claude charged for each person's readings and messages to the assistant this month, second looks and useless answers included. An answer that is used again costs nothing. The line above the list has the total for this month and the last, with accounts that were deleted since. Under **Sort by**, choose a cost to see who spent the most. Months begin at midnight UTC.

"1 call without a price" means that a call has no known price: it was cancelled, or it failed. Claude may have charged for it. A call that is still under way is only counted once it ends.

- **Block** signs someone out everywhere and keeps them out until you choose **Unblock**. Their Fables are kept.
- **Delete account** removes the account and its Fables for good, and asks you to type the address first. Their pictures and Claude's answers go with it, and the files about a day later. What the readings cost and what was used are kept without a name. The invite and the audit log keep the address. They can join again with a new account.

Someone who signs up but never confirms their address isn't in the list. That account is deleted 30 days after the last sign-up with the address.

People can't delete their own account yet. The privacy page tells them to write to support@floorfable.app from the address of their account.

**A block doesn't hold against `ADMIN_EMAILS`.** Whoever is added there can sign in again.

## Usage

**Usage** shows what Claude costs, what people use, where new people stop, how well readings work and how much space the pictures take. It only has totals, never what one person did. Weeks begin on Monday at midnight UTC. **From the start** goes by month.

| Number | What is counted |
| --- | --- |
| **A home on average** | All dollars for reading plans in the period, divided by the homes that gave at least one floor. Searches, second looks, failures, further floors and plans that were read again are in the dollars, but none of them is another home. A further floor is one that was read for a Fable that already existed. If that Fable or its account was deleted since, Floorfable can't tell any more, and the floor counts as a home of its own. "At least" means that some calls have no known price. |
| **Fables opened** | Once a day for each person and Fable, also when the app opens the last one by itself |
| **New Fables saved** | The sample too |
| **Where new people stop** | Accounts that joined in the period and still exist, and how far they got until today. Each step needs the one before. Only adding a floor isn't an edit. Coming back means a visit in a later week than the first edit. |
| **How well readings work** | The last try of each floor. Half of them took up to the first time, and 9 of 10 up to the second. Floors with a saved answer count too, and those arrive at once. |
| **Stored pictures** | All pictures of all accounts right now. The period, the switch and the marks don't change it. |

Everybody counts the same, also admins. There are two ways to leave accounts out:

- **Leave out admins** is a switch on the page. It's off each time you open Usage.
- **Leave out of Usage** in the details of a person in **People** leaves out that account for every admin, until a super admin chooses **Count in Usage again**. It changes nothing for the person. Both are in the audit log. Super admins can't be marked, but the switch leaves them out. If a marked account becomes a super admin, the mark is ignored for as long as they are one.

Under the costs, the page says how many dollars aren't shown because of these two, and how many of those calls have no price. Together with the ones shown, they are the total in **People** for the same month.

Accounts that were deleted still count, but not in the number of people. The page says so if a period begins before Floorfable recorded what people do. Costs go back further.

**After 13 months, only counts for each day are left** of what people did. You see them with **From the start**, under **What people use**. They don't say how many people it was. Whoever was an admin or left out when the counts were made stays that way in them, whatever you change later. New people, readings and the average home only count from where everything is still there, and the page says since when. Costs are kept for good.

## 3D models

**3D models** shows the products whose models wait for a choice, with those that somebody placed in a home first. Next to the store's photo are the results, **A** and **B**, each from four sides and as a model you can drag around. Below are warnings from the automatic checks. They miss things, so look at **Top** too: some models are only skewed from above.

| Choice | Key | What happens |
| --- | --- | --- |
| **Pick A**, **Pick B** | A, B | That model is checked once more and published, usually within a minute |
| **Turn it** | Shift+A, Shift+B | Turns a model by a quarter, until **Front** shows its front. The turn is saved with the pick. |
| **Mark glass**, **Mark finely**, **Unmark** | | Dragging over the large model marks what is clear glass, in blue. The mark is saved with the pick. |
| **Neither** | N | The app keeps the shape it draws today |
| **Try again** | T | New models are made. The product comes back once they are done. |
| **Skip** | S | Shows the next product, and saves nothing |

**Mark clear glass before you pick.** The generators make it white or milky, and the app only sees through what is marked. A stroke marks both sides of a thin top and leaves out what stands at an angle to it, such as legs and rims. Use **Mark finely** near a thin pole, and **Unmark** for what was hit by mistake. The arrow keys turn the model while you mark. Leave dark or frosted glass unmarked, because marked glass always becomes clear. A lit lamp's glass glows instead of being see-through.

A choice can't be changed. If someone else was faster, the page says so and keeps theirs. A model that can't be drawn can't be picked.

**Failed** lists the products whose models couldn't be made, and picks that failed the last check, with the reason. **Try again** lines one up again.

The page needs the [furniture catalog](../services/catalog/README.md#3d-models) with 3D models switched on. The catalog keeps who chose, as the id of the account, and when.

## Turning sign-in off

**Sign-in** is the switch for an emergency. It asks first, and says how many people are signed out.

| While sign-in is off | Signed out at once | Can sign in |
| --- | --- | --- |
| Super admins and exceptions | no | yes |
| Admins | yes | yes |
| Users | yes | no |

- **Nobody can join,** except super admins. Invites aren't used up, and work again if you turn sign-in on within their 24 hours.
- **No new reading starts, and the assistant answers nothing.** One that Claude is working on is finished.
- **People who were working** keep their home on screen. Their changes are saved once they sign in again.
- **To make an exception,** open **People**, choose the person, then **Keep signed in during an emergency**. This works beforehand too.

## Backups

**Last good backup** says when the newest [backup](self-hosting.md#backups) that has everything was made. It's marked once it's older than 36 hours, because a night was missed, or if it's in the future, because a clock was wrong. **None** means that there's no good backup yet.

Nothing sends an alert. After a restore, it shows the backup before the one that was restored, until the next one is made.

## Audit log

It shows who joined, with which invite, and what admins did, newest first. Entries keep the addresses even after an account is deleted. The app can't change or delete them. What was done about one person is under **History** in their details, up to the newest 50 entries.
