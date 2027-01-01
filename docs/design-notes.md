# Design notes

Code comments aren't allowed in this repo. These are the reasons that names and types can't carry, for things that would surprise you. What the code shows by itself doesn't belong here.

## Reading plans

- **Pictures are resized before Claude gets them** (`src/server/image.ts`). Claude shrinks anything over 2576 pixels or 4784 tiles, which would shift [every position it reports](https://platform.claude.com/docs/en/build-with-claude/vision-coordinates).
- **The same page must give the same bytes, or it's paid for twice.** So the browser draws PDF pages on the processor and finishes each step before the next (`src/components/studio/document.ts`), because the graphics card and the timing of frames change edges slightly.
- **A large cut is sent as WebP without its colour profile** (`src/components/studio/lossless-webp.ts`). Chrome adds a profile that its PNGs don't have, and sharp applies it, which shifts some colours by one. The plan would then be paid for twice. A browser that writes lossy WebP, or none, keeps sending PNG. Cuts under 1 MB stay PNG, because scans get larger as WebP.
- **The search for blank borders is our own** (`src/server/content-edges.ts`), because sharp's `trim` smooths the whole picture first. It has to agree with `trim` to the pixel, or saved readings aren't recognised.
- **That search may only take so many looks** (`MAX_LOOKS`). A small file full of single dots would otherwise hold up everyone's requests for seconds. After that, `trim` does the work away from the main thread.
- **A picture is never unpacked whole by our code.** 48 megapixels take 140 MB, several times over. The order of sharp's calls decides this: `extract` after `autoOrient` unpacks everything, though the result looks the same.
- **sharp may open only four formats, and its cache is off** (`src/server/open-picture.ts`). It works through a file before it knows the format, and a few tiny SVGs once took every thread. The cache kept unpacked photos in memory whatever its limit said.
- **A worker prepares one picture at a time** (`src/server/picture-line.ts`), or their memory would add up. A person has only one in preparation, whatever they send (`take-task.ts`). Without that, 60 pictures of one person made someone else wait 20 seconds.
- **Only good answers are used again** (`src/server/worker/judge.ts`). A refusal can be a mistake, and if it were used again, that picture could never be read. The rule is checked again whenever a saved answer is used.
- **Of several good answers, the one asked for last counts,** because someone asked for it when something was wrong.
- **A picture is only read as a whole if the search failed because of the picture** (`isAboutThePicture` in `src/components/studio/readings/reading-error.ts`). A busy Claude would otherwise lead straight to the next paid request.
- **Construction sets repeat every floor** as framing and foundation plans, with the right outline but no doors, so the finder is told to skip them. A drawing three times smaller than another of its floor is a thumbnail and doesn't count.
- **The finder is asked what the front view shows, not which way the ridge runs** (`seen_from_front`), because it often got the direction wrong. It's asked for the slope of small gables too, though nothing uses it: otherwise that slope ended up on the main roof.
- **At most 20 pages are searched.** With more pictures in one request, Claude accepts only smaller ones.

### Talking to Claude

- **The SDK gets the schema but not the parser** (`src/server/ai/ask-claude.ts`). With the parser, it throws on cut-off JSON before we can see why Claude stopped.
- **Early versions of Node 26 are left out** (`engines` in `package.json`). From 26.3.1 to 26.5.0, `fetch` sends requests over HTTP/2 one after another once a connection is open, so Claude would get one question at a time.
- **A spent budget is partly recognised by its words** (`isOutOfMoney` in `src/server/ai/claude-error.ts`). A limit set in the Console and an empty balance look like any other invalid request.
- **A failed request answers 500 or 503, never 502 or 504.** Cloudflare may replace those two with a page of its own.
- **Who is signed in is asked again right before we call Claude,** because a plan can wait for a long time. An answer that is already on its way is finished and saved, because it's paid for.
- **A question is only sent once its record is saved** (`src/server/ai/calls.ts`). The feature that asks writes the record in its own transaction, together with its own checks, and that can still be undone. So the module waits until the transaction is over, and then looks from outside whether the record is there. Whatever Claude is paid for has a row, even if the worker disappears. Only `npm run eval` asks without one, and prints what it cost.
- **A feature that says no has the record deleted again.** An earlier try may have saved it although the reply of the database got lost.
- **A call without `ended_at` is under way while its lease runs, and lost after that.** Its price is unknown then, not zero. `ended_at` is when Claude was done, though saving that can take another 5 minutes.
- **`outcome` is only about Claude.** An answer that no home can be built from is `answered`. The database has no list of what it may be, because a word missing there would keep a price from being saved.
- **A question with a limit on its answer (`mostTokens`) isn't handed to another model** if the first one declines. That one could cost more than the limit allows for.

## The queue for readings

A worker (`src/server/worker`) prepares pictures and asks Claude. The web app (`src/server/readings`) only starts a reading, says how it stands and cancels it. A reading is a search or a home, and its tasks are the search itself or the floors. A question is what Claude is asked and paid for, and several tasks can wait for one. The studio (`src/components/studio/readings`) starts readings and follows them.

- **A lease says that somebody is working, whatever the state says.** A cancelled question keeps its lease until its call has ended, so the limit on calls holds meanwhile too.
- **Time is `clock_timestamp()`, never `now()`,** which is when the transaction began. After waiting for a lock, that would still see a lease that has run out.
- **Whatever decides about a person's readings holds that person's row first,** and waits in a line for it. So a task can't join a question that is just ending, and eight floors waiting for one row don't use up every connection.
- **Work is taken behind a lock of its own** (`holdTaking`). Two workers could otherwise both count 19 calls under way and both begin the last one.
- **The row for the price of a call has a lease of its own** (`claude_calls`), because it's all that's left if the account is deleted during the call.
- **A worker also counts its own calls** (`run-worker.ts`), because leases run out when Postgres is away for a minute. If only one of several workers loses Postgres, the others fill its places meanwhile, and together they can pass `CLAUDE_CALLS_AT_ONCE`.
- **Leave to ask Claude is good for 30 seconds, by the worker's own clock** (`src/server/ai/calls.ts`). If the database replies later, the lease may be over or the person blocked, so the worker asks for leave again.
- **Whoever looks writes down what was interrupted** (`noteInterrupted`). Everything else can then trust the states, even if no worker is left.
- **A question only notes a first answer that a home can be built from** (`first_answer_id`), so the database alone can decide what an interrupted second look leaves behind.
- **The id of a reading only counts together with its person,** because the browser picks it. Refusing somebody else's id would tell that it exists.
- **Cancel works for an id that isn't there yet,** because it can overtake the request it's meant for.
- **A fourth unfinished home or search is refused, and the studio asks again until there's room.** Only while no worker runs, a fourth search ends the oldest one that still waits. After a few reloads nobody can see or cancel those, and it would wait behind them for good.
- **The studio never gives up on a reading that has started** (`follow-reading.ts`), because it's paid for and goes on without the tab. Only **Cancel** ends it, and is sent until the server has it. A start without a reply is sent again with the same id, so it can't start twice.
- **The web app has no key for Claude, no instructions and no sharp.** So what it imports from `src/server/readings` must never lead to `src/server/worker`.
- **Nothing asks Claude twice.** The SDK's own repeats are off (`src/server/ai/ask-claude.ts`), and so is its log, which would print what it can't read.
- **A model that declined can cost something too** (`src/server/ai/claude-cost.ts`), and only `usage.iterations` says so. [Some reasons are free](https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback/pricing) if nothing was written yet.
- **A connection that breaks in the middle of an answer counts as unreachable,** not as a bad answer. After a bad answer the studio reads the whole picture instead, which would be the next paid request.
- **Room for pictures is given out in the worker** (`room.ts`), because the size of a page is only known once it's prepared. Only one search at a time may ask for more, and nothing new is taken while it waits, so none waits for good.
- **A long search takes the room of many homes.** Five searches of 20 detailed pages filled a worker, and at times only 9 to 15 of 20 calls were under way. So a second worker helps although the limit on calls stays the same.
- **A worker that is asked to stop gives back a question it hasn't asked yet** (`askQuestion`). Its call could otherwise begin so late that it takes longer than the 16 minutes a worker gets.
- **After the storage failed, a worker takes nothing until it answers again** (`storage-trouble.ts`). An outage of a minute would otherwise turn the whole queue into failures.
- **The log never quotes** (`report-problem.ts`). The message of a failed `JSON.parse` contains a piece of the text, which can be the name of a room.
- **If one floor fails, the home is built from the others.** They're paid for. The failed one goes to the card, which is there after a reload too, so there is one message for it and not two.
- **A reading is meant for one Fable, fixed when it's asked for.** For a new home that's an id no Fable has yet, and its first save takes it. So two tabs that open the same reading make one Fable: the second save is a conflict, not another home.
- **A save says which floors it takes over** (`takeFloors` in `src/server/readings/take-floors.ts`), and marks them in its own transaction. A refused save leaves the card, and a repeated one finds the marks already made. Marks for readings that aren't the person's are passed over, because a save must not fail for them.
- **A taken floor takes its earlier failures with it** (`dropEarlierFailures`): the same picture, meant for the same Fable, in a reading asked for before. Otherwise the card would go on saying that a floor in the home couldn't be read, and **Try again** would pay for it once more.
- **Readings that ended before there were cards count as taken** (`earlier-readings.ts` in `src/server/migrations`). Nothing says which of them are in a Fable, and nobody could come back to them before.
- **A sample floor that was read again opens in a new sample house,** because the reading holds only that floor. Never in the home on screen, which can be a Fable that began as the sample. Its title is enough to know it: a renamed sample is saved, so the Fable of its reading exists.
- **The card leaves out what this tab already has:** the reading it's following, and floors of the open home that aren't saved yet.
- **Try again names the number of the failed try** (`src/server/readings/try-again.ts`), and is counted up in the same update. A second click finds another number and changes nothing.
- **Try again first looks for an answer that came late.** It was paid for, so it's used if a home can be built from it, also for **Read this plan again**. Otherwise Claude is asked anew, from the prepared picture if there is one, else from the upload.
- **A floor that's tried again belongs to the session that asked for it,** because the first one may have ended. It counts towards the three unfinished homes.
- **Nothing opens by itself.** Someone may be at work on another home when a reading ends.
- **A worker needs `ADMIN_EMAILS` too,** because super admins may still read plans while sign-in is off. The clean-up also has to know them: without the setting, the daily counts without admins would include super admins for good.

## Designs by AI

`src/lib/design` has the answers and the rules for placing, `src/server/designs` what the web app does, and `src/server/worker/design` the work. A design follows the same rules as a reading: claims, leases, the person's row first, and no question asked twice.

- **Claude never decides whether something fits, exists or can be paid for.** It picks from a numbered list of offers and rooms, so it can't make one up. Code then checks every place and adds up the prices in cents.
- **A repair is a new question with the reasons,** and only for what was turned down. There are at most two. If one fails, the pieces that already fit are kept.
- **What's missing is worked out by sharing pieces out among the lines of the plan** (`share-out.ts`). Claude names an offer and not the line it's for, and lines may share offers. So each piece counts for one line, with the fewest left over. A piece that was turned down explains one line that is still short, and the same offer turned down again after a repair counts as the same piece.
- **A piece that nearly fits is moved by up to 30 cm** before it's turned down. A question costs more than a few tries.
- **Pieces are placed under stricter rules than people have:** doors, passages and windows stay free, and every room within reach. Rugs are exempt, because one walks over them.
- **A room is only cleared if something new goes into it,** so a design that runs out of budget leaves no empty rooms.
- **The limit counts the worst case before each question.** A byte counts as a token, the length of the answer is cut to what's left, and an answer without a known price counts as the most it could have cost. Falling back to another model is off, because its price would differ.
- **A design works on a copy of the home and the answers** (`design_papers`). What people change meanwhile can't mix with it. The copy goes with the Fable, but the row in `designs` stays, so deleting a Fable doesn't give back a design for the day.
- **Only designs that asked Claude something count for the day.** If the catalog is down, nobody loses one.
- **A design is lost with its tab, unlike a reading.** A reading is kept with its home, but an unseen design would block the next one.
- **The preview is worked out in the browser from the real home** (`withDesign`), and keeping it does the same once more as one step. So nothing has to be put back after **Discard**, and changes to the roof or name made meanwhile survive.
- **What a room is for is kept with its floor, place in the list and name.** After a new reading, an answer about a room that is no longer there is left out.

## Uploads and pictures

- **A refusal is sent at once, but part of the rest is still read and thrown away** (`src/server/capped-body.ts`). Closing at once cost clients such as `cloudflared` 4 to 9 answers in 100.
- **An upload has to say its length** (`src/server/pass-on.ts`). The storage then gets one ordinary request, and one that breaks off leaves nothing behind. Left alone, the S3 client sends signed chunks instead.
- **Hundreds of uploads at once keep new visitors waiting for seconds.** They wait to be let in at all, while Node passes on a piece of every upload in between. Connections that were already open got their answers in under 0.1 seconds. A pause after every piece (`setImmediate`) didn't reliably help.
- **Whoever hangs up has to end the request to the storage too.** The S3 client doesn't notice that its stream has failed and would wait for good.
- **The storage is asked before the body is sent** (`expectContinueHeader`), so a full one says so first. It also gives each upload its own connection, so slow senders can't use up those of others.
- **A picture's row is saved before its file is written** (`src/server/pictures.ts`), so there's never a file that no row knows about.
- **The database itself notes the file of every deleted row** (`note_deleted_file`), so no code can forget it. The clean-up waits a day before it deletes the file, because an upload may still be on its way and a backup may still need the file.
- **A picture never changes, and a Fable names it by id.** So walls and picture always belong together, and a duplicate needs no copy.
- **Saving changes the picture's row even if nothing about it is new** (`markUsed`). Whoever deletes unused pictures at that moment then has to look again; a lock alone wouldn't make them.
- **Storage limits are checked when an upload starts, never when something is saved,** so nobody loses work over them.
- **A prepared picture remembers its upload** (`made_from`). If the answer got lost, the browser asks again with the id of an upload that is gone by then.
- **The small plans in Your Fables are drawn from the saved rooms when they're asked for** (`thumbnails.ts`), as an SVG without furniture. A shrunken scan was hard to tell from the next one, and a home drawn by hand had none. The column `thumbnail` in `pictures` isn't written any more, and can go in a later release.
- **The browser keeps plan pictures, but asks before it shows one** (`no-cache`). Who is signed in and whose picture it is are checked before every 304. The small plans aren't asked for again for 30 days, because the wait is the trips and not their size. A session lasts no longer, so more would gain nothing. Their address changes with every save, but not when a release draws them differently, so that takes up to 30 days to reach everyone. `Vary: Cookie` keeps them from anyone who signs in later.
- **A picture has no `ETag` if the connection closes after it** (`showsItsEnd`), so it's sent anew each time. Older nginx speaks HTTP/1.0 to the app, where a picture that breaks off looks whole, and the browser would keep half of it. Its length can't tell, because Next.js removes `content-length`.
- **Signing out empties the browser's cache** (`Clear-Site-Data`), because a plan can show a name or a street. The app's scripts go with it and load again.
- **The names of the sample's pictures stay for good** (`src/lib/picture.ts`), because saved Fables refer to them. The three of the first sample house are still served for that reason, though new visitors see another home (`src/lib/columbia`). The first one lives on in `sample-house.ts` for the tests and the evaluation.

## Cleaning up

Once an hour, one worker deletes what has run out (`src/server/cleaning`). The table in [#201](https://github.com/petzkod5/floorfable/issues/201) says what goes when.

- **Every step first renews the turn in its own transaction** (`isStillCleaning`). That holds the row until the step is saved, so a worker that was frozen and one that took over never delete at the same time.
- **A turn that began in the future doesn't count** (`beginCleaning`). After a clock that ran ahead, nothing would be deleted until that date.
- **Expired sign-ins are deleted in parts,** because a million at once held up the emergency switch for 13 seconds.
- **Whether something is used is always asked again behind the person's row.** Whoever starts using a picture or an answer holds that row too, so it can't happen in between. The foreign keys would refuse the rest.
- **Someone who is busy is left for later** (`cleanUnlessBusy`): tried three times, then an hour later. A save never waits behind a clean-up that waits for something else.
- **The mark on an unused picture only starts its 7 days.** What refers to the picture decides whether it goes.
- **A reading that is still being worked on is never ended,** however old it is, because it may just have been paid for.
- **A cancelled question stays until its lease is over.** It still counts as a call to Claude.
- **An answer also stays while its question does.** One that arrived late belongs to a floor that doesn't point to it yet.
- **Ids of ended readings are deleted in parts and without the person's row** (`ended-readings.ts`). One person can make a million of them in an hour, and that person's saves waited more than 15 seconds.
- **Events about use become counts by whole days, oldest first** (`old-uses.ts`). One statement deletes a day's events and saves how many it deleted, so nothing is lost or counted twice, wherever a worker stops. The counts are made once: who is an admin or left out is asked at that moment, and never again.
- **A day goes 13 months after its beginning, not its end.** Its last events are then a few hours short of 13 months, but none is ever kept longer than that and the hour until the next clean-up. The months are added to the day and not taken from today, because 13 months before March 31 is already February 28.
- **Counts are added if the day already has some.** That only happens after a clock was wrong. Without it, every later clean-up would fail at that day.
- **Signing up again starts the 30 days of an unconfirmed account anew** (`createdAt`). `link_until` keeps the account while a link to confirm it may work, because the database doesn't know those links.
- **The files of a batch that fail are tried again in another order,** so a few that can't be deleted don't stand in front of the rest.

## Backups

- **The dump and the list of pictures come from one snapshot.** Otherwise a picture could be deleted or added between the two. `psql` holds the snapshot open, starts `pg_dump` with it, and then writes the list in the same transaction.
- **The list is emptied first and written last.** A dump that fails leaves a list that can't be read, so it's never taken for a backup.
- **A backup counts once every listed picture is there with the right size.** `back-up` lists the bucket again after copying, and only then stores the dump, its list and the time that Admin shows. The list is stored last, because it's what makes a backup complete.
- **The app only has the public key.** Someone who gets into the server can't read older backups. The format is that of [age](https://age-encryption.org), so its own program opens them too.
- **New keys are post-quantum, and older ones still work.** A server with an older pair would otherwise stop backing up after an update. The two kinds make files of different sizes, so `encryptedSize` needs the key. The `age` program opens the new kind from version 1.3.
- **The list isn't encrypted.** It holds random names and sizes, which the bucket shows anyway, and old backups have to be deleted without the private key.
- **Each pair of keys has its own folder.** After a change of keys, every picture is copied again, so no new backup relies on the old key.
- **The view `backed_up_pictures` says which pictures are kept.** A new table that refers to pictures has to be added there, or its pictures are missing after a restore. Uploads and the pages of a reading aren't kept.
- **Unfinished readings end during a restore,** as if the worker was gone. Going on with them would pay Claude again for work that the old server may have finished.
- **`prepare-restored` refuses a database with a session.** Sessions are never in a dump, so one means that people are using this database.
- **It also refuses a database without an account.** Otherwise a failed restore would look like a good one, and 14 days later backups of an empty database would have replaced the real ones.
- **A damaged picture doesn't stop a restore.** It's named, the home opens without it, and `is_lost` keeps it out of later backups, which would never be good otherwise. `is_stored` can't say this, because such a home couldn't be saved any more.
- **Checking a backup writes nothing** (`checkBackup`). On a server in use, `fetch-backup` would bring back pictures that people have deleted. The database no longer knows them, so nothing would ever delete them again.
- **The name of a picture is encrypted with it** (`sealed-picture.ts`). Someone who can write to the bucket could otherwise swap two pictures, and one person would see another's plan. Opened with the `age` program, a picture has its name in the first 36 bytes.
- **The newest three backups stay, whatever their age.** A clock that runs ahead for one night would otherwise delete all the others.
- **The dump lies unencrypted on the server until `back-up` ran.** It's in a volume of its own, for the one user that both images share. `back-up` removes it, also after an error.
- **Only one backup runs at a time,** held by a lock in the database, because two would delete each other's files. `dump` takes the same lock, or it could write over a dump that is being taken.

## Signing in

- **Each page checks who is signed in, not the layout around it.** Next.js can keep a layout while the page inside it changes, so a check there can be skipped.
- **Two rules cover most of what follows.** No answer, and no waiting time, may show whether an address has an account. What a stranger can cause never stands in front of what only the owner of an account can cause.
- **Accounts are joined only when both sides have confirmed the email.** Otherwise someone could sign up with your address, wait for you to arrive through Google, and keep their password for your account.
- **Until an email is confirmed, a second sign-up removes the first password** (`src/server/unconfirmed-accounts.ts`). Nobody knows which of the two owns the mailbox, so the password is chosen through a link sent there.
- **A confirmation link only works in a browser that knows the password** (`src/server/known-browser.ts`). Elsewhere, a stranger may have asked for the link, so whoever opens it chooses a new password. The cookie belongs to one saved password and not to the email, which someone else can sign up with later.
- **A password try is counted before the password is checked,** and taken back if it was right. Counting afterwards let a burst of guesses through. A try that was never checked, because the line was full, is taken back too.
- **Requests from other websites are refused before a try is counted** (`src/server/auth-guards.ts`). Better Auth only does this later, so any page could have locked someone out through its visitors.
- **Emails that anyone can ask for are counted for each recipient, and the last two of five are kept for password links** (`src/server/limited-email.ts`). So while nothing more is sent, the mailbox still holds a link that lets its owner in.
- **Signing up and Forgot password take at least half a second** (`TELLS_NOTHING`), because sending an email, saving an account and doing neither differ by a few milliseconds.
- **The page after signing up never promises a link,** because an address with an account gets none.
- **Forgot password never waits for a lock** (`transactUnlessBusy`). If one isn't free at once, it leaves out its own step, such as making a super admin's account. The answer is the same.
- **Better Auth only answers the paths the app uses, with the fields its forms send** (`IN_USE` in `src/server/auth-guards.ts`, `src/server/auth-bodies.ts`). It counts requests for each path before it looks whether the path exists, so made-up ones filled the database.
- **Names from another service are shortened, not refused,** because nobody could do anything about it there. Our own form refuses a long name: Better Auth repeats the name as it was sent if the email is taken, so a shortened one would give the address away.
- **After signing in, the saved password is looked at once more** (`src/server/replaced-passwords.ts`). A reset during the check only ends the sessions that exist by then.
- **A copy of the database opens no account.** Links for passwords are stored as hashes, invites are signed with a key derived from the app's secret, and keys from other services are dropped.
- **The origin check is switched on by name** (`disableOriginCheck: false`). Better Auth quietly turns it off in tests, which would then prove nothing.
- **The test account needs `NODE_ENV` to be `development`,** not just anything but production, so a missing setting leaves it out. Starting the app anywhere else removes its password, in case the database came from someone's computer.
- **`VISITOR_ADDRESS_HEADER` switches `TRUSTED_PROXIES` off** (`src/server/visitor-address.ts`). Better Auth would skip trusted addresses in that header too, and put people behind iCloud Private Relay on one shared limit.
- **Pocket ID has to send a signed ID token** (`accountSubject`), because Better Auth accepts an answer that has none.
- **An email is tried again only if the service surely didn't take it** (`src/server/email-error.ts`). A connection that breaks later proves nothing, and the person could get it twice.
- **The library's error about an email is never logged,** because it may repeat the address or the text.
- **Requests for Fables say who they're for** (`OWNER_HEADER`), because someone else may have signed in from another tab.

## Admin and invites

- **The database never says that someone is a super admin** (`roleOf` in `src/lib/access-rules.ts`). The role is worked out on every request, so the list on the server is the only way to become one.
- **Whether someone may be signed in is asked on every request,** not only when a session starts (`letIn` in `src/server/people.ts`). A sign-in under way during a block can still save its session a moment later. `currentSession` takes the answer from Better Auth's hook instead of asking again, and without one it lets nobody in.
- **Turning sign-in off deletes sessions, though every request is checked anyway** (`src/server/emergency.ts`). Admins may sign in again, so a request couldn't tell their old session from a new one. Turning it on deletes those of everyone it kept out, or a late one would come alive.
- **An admin change checks the admin again inside its transaction** (`src/server/admin-change.ts`), because a slow request can outlive the session and the role.
- **A missing address and `/admin` are the same page** (`src/app/[...elsewhere]/page.tsx`). A page of its own would give itself away, because Next.js names the route in its answer. The panel's code is loaded late, or every missing page would list it.
- **Opening an invite only sets a cookie,** because email scanners open links too.
- **An unconfirmed account can hold several invites.** If it kept only the last, a stranger with an invite of their own could sign up with your address, move on, and leave you with none.
- **Only the Forgot password form offers the opened invite to an unconfirmed account** (`offerToUnconfirmed`). The app sends such emails by itself too, and anyone could then take the invite of whoever opens a link to their account.
- **Send again and Cancel name the invite, not the address.** The list may be old by the time someone clicks, and an address would invite someone who has just joined.
- **"Blocked" and "paused" appear only after the right password,** so strangers learn nothing. The sign-in page believes the setting and not its own address, which someone may reload later.
- **The panel shows a setting only once the server has confirmed it** (`saved-settings.ts`), because answers can arrive out of order.
- **Admin ignores clicks for half a second after its buttons change** (`double-click.ts`). The second click of a double click would land on the opposite action.
- **A person's details are a dialog only where they cover the list** (`DetailsFrame.tsx`), because Tab would go to rows behind them. What a change did is said inside too, because the line above the list can't be heard then.
- **People has the cost of this month and of the last,** because on the first of a month this one says nothing yet. Both go by UTC, so every admin sees the same sums.
- **People shows 100 rows until someone asks for more** (`use-first-rows.ts`), because drawing thousands took seconds. Search, filters, sorting and sums still go through everyone. The person opened last keeps their row wherever it is in the list, or closing their details would lose your place.
- **A call without a price is named, not counted as zero** (`describe-cost.ts`). Claude may have charged for a call that was cancelled or lost.
- **The audit log is read from a position, not a page number** (`src/server/audit-log.ts`), so an entry written meanwhile neither repeats nor hides one.

## What people use

The server writes one row in `usage_events` for each thing that somebody did (`src/server/usage`). The browser sends nothing for it.

- **An event is written after the change is saved, in the background** (`recordUse`). If that fails, it's in the log, and the person notices nothing. An event can be lost that way, but none tells of something that was undone.
- **Events wait in a line,** so they never use more than one connection. If too many wait, some are lost, because saving a home matters more. The log only gets their number, once a minute (`lost-events.ts`), or one busy person could fill the disk with it.
- **A save holds its Fable `FOR NO KEY UPDATE`** (`holdFable` in `src/server/save-fable.ts`). With `FOR UPDATE` it would wait for an event about the same Fable that is just being written.
- **`use.ts` is the only list of events.** Its schemas allow numbers, ids of readings, yes or no, and words from fixed lists, so nothing that somebody typed can get in. The privacy page says what is noted, so a new event may need a new sentence there.
- **After a deletion the rows stay without the ids** of the account and the Fable. A day has only one row for a visit, for the stores, and for opening and for editing a Fable, but the database only insists on that while the ids are there (`NULLS DISTINCT`). Otherwise two rows that lose their ids would be equal, and the deletion would fail.
- **Deleting a Fable is noted without its id,** because there's no Fable left to point to. The same goes for the start of a reading for a new home.
- **A day is a day in UTC,** as in Admin.
- **Every way a floor or a search can end goes through `noteTasks`,** so `reading-ended` is collected there. A floor that's tried again ends more than once, and the latest event for a reading and position counts. Its time is that of the change, not of the writing.
- **An answer that came late has no seconds,** because the floor had already ended, and the time since then says nothing about the reading. Neither has one that was interrupted: it ends when somebody notices, which can be days later after a backup was restored.
- **Every way a design can end goes through `endDesigns`,** which also collects `design-ended`. Its seconds start when a worker takes it, so one cancelled before that has none, and neither has an interrupted one.
- **A home that is saved as a whole counts as changed floors,** because what was sent doesn't say which floors are new. Furniture or a plan that changed in the same save isn't noted.
- **Opening a home is noted once a day** for each person and Fable. The app also opens homes by itself, such as the last one, and the server can't tell that from a click, so the number of loads would say little.
- **At most 1,000 events in 24 hours are noted for one account** (`MOST_A_DAY`), and the rest is left out. Deleting an account takes the ids out of all of its events, and with a million of them Postgres would give up on that.
- **A visit is noted where `last_seen_at` is saved:** at most once an hour, and again after midnight UTC, so that the new day isn't missed.

### The page about use

Usage in Admin adds all of this up when someone opens it (`src/server/usage/read-usage.ts`).

- **People and Usage add up dollars with the same SQL** (`COST_COLUMNS` in `src/server/reading-costs.ts`), so they can't disagree about a call without a price.
- **The answer has no id, no address and no number of accounts that are left out.** Whoever is left out is found first (`findLeftOut`), because only the server knows who is a super admin. About them the answer has only what People shows too: the dollars and the calls without a price.
- **Leaving someone out is a mark on the account, not a list of its own.** It goes when the account goes, and it's set like an emergency exception. It never ends a session, because it doesn't change what the person may do. A super admin's mark is ignored (`isAlwaysLeftOut`), because nobody could take it away.
- **A home's average is a division of two totals.** No call is matched to a home. Dollars from before the events are complete don't count for it (`completeFrom` in `period.ts`), because nobody knows how many homes they gave. The events are complete from the first one, or from the day after the last one that only has counts.
- **A home is a reading without a Fable.** Someone who picks one floor at a time starts a reading for each, and all but the first are for a Fable that exists. Deleting the Fable empties that column, so its further floors look like homes afterwards.
- **An edit that only changed `floors` isn't an edit for the steps of new people.** Picking another floor saves the whole Fable again.
- **Accounts that joined before the events are complete aren't in the steps of new people,** or they would look as if they had stopped.
- **The latest end of a floor counts in all of time, not in the period** (`judge-readings.ts`). A floor that failed in one month and worked in the next belongs to the next.
- **The steps of new people are grouped, not joined** (`count-newcomers.ts`). Postgres can't guess how many rows a condition on `details` leaves, and compared every Fable with every floor.
- **How often something was used goes by the name of the event only** (`count-uses.ts`), so the counts in `usage_days` are added to it. They don't say how many people it was, so neither does any number they're part of. Whatever has fewer details than the events starts later on the page, and the page says so.
- **"From the start" goes by month and not by week,** because the bars of a few years would be too thin on a phone. It's the only period that goes back far enough for `usage_days`.
- **A day with only accounts that are left out is saved with zeros,** so the page still knows when the recording began.
- **A call that is over without an outcome counts as failed.** Its worker is gone.

## The database

- **Change the database in two releases when something goes away** (expand/contract). The migration runs before the new pods start, and the pods and worker of the version before keep running until the new ones are ready. So a release must not drop, rename or change the type of a table or column that the version before still reads or writes. First release: add the new shape, and make the code write both and read the new one. Later release, once no running version uses the old shape: remove it. `scripts/check-migrations.ts` fails CI when a migration added or changed in a pull request has `DROP TABLE`, `DROP COLUMN`, `RENAME` or `ALTER ... TYPE` and no line that says `-- contract: <why it is safe>`. Add that line only when the version before doesn't use what goes away.
- **The app keeps working when the database has migrations it doesn't know,** as long as the migrations it does know are unchanged. Otherwise the old pods would fail the health check and refuse to start as soon as the new migration ran. A migration whose name differs at the same place still counts as newer, which catches two branches that each added one.
- **Only add migrations at the end of the list** (`src/server/migrations`). One in a different place makes the database count as newer, which also catches two branches that each added one.
- **`currentDatabase()` gives everyone the open transaction** (`src/server/current-database.ts`). A second one could wait forever for a lock that the first holds, and Postgres can't see that.
- **Work that outlives a request leaves the transaction first** (`runInBackground`), or it would be undone with it. That's why it takes a function and not a promise.
- **Everyone takes locks in the same order:** access, addresses, invites, people, sessions, Fables, pictures. Postgres may still end a transaction, which then runs again, so never send an email inside one.
- **The access lock is an advisory lock** (`src/server/locks.ts`). Postgres lets newcomers share a locked row while a change waits, and a steady flow of sign-ups kept the emergency switch out for good.
- **Every step about an unconfirmed account holds its address.** Without that, two sign-ups at once for a new address got other answers than for a taken one.
- **Work waits in line before it takes a connection** (`src/server/turns.ts`). Ten requests that wait for the same lock hold every connection, and an admin then waited 9 seconds. The lines only count within one running app; the locks are what make it right.
- **At most three passwords are hashed at once, in two lines** (`src/server/password-turns.ts`). Hashing uses the threads that also check every session cookie. The third place is for people with a link, so guessing can't keep an owner out.
- **A sign-up's password is hashed before its transaction** (`hashOnce`), which would otherwise hold a connection and the access lock while it waits in line.
- **Pages and API routes each have their own copy of the server's modules** in a production build, with their own pools. What must exist once is kept on `globalThis`.
- **The app stops itself if the database doesn't fit** (`src/instrumentation.ts`). After an error there, Next.js would go on and answer everything with 500.
- **A connection in use has its own error listener.** `pg` only listens to idle ones, so Postgres ending one transaction would stop the whole app.
- **A connection that is silent for 35 seconds is ended** (`src/server/database.ts`), because no statement may take that long. `query_timeout` of `pg` would put it back into the pool, where the next query hangs too. Migrations have no such limit, and neither has the connection that holds the lock of a backup, because it's silent while files are copied.
- **Plans and furniture are `json`, not `jsonb`,** which refuses the character U+0000 that text from a PDF can contain.
- **The times in our tables are exact to the millisecond,** as in JavaScript. Finer ones would be rounded on the way, and the audit log would skip entries.
- **The Postgres for tests belongs to a process of its own** (`scripts/keep-test-postgres.ts`), because Vitest doesn't clean up after Ctrl+C. It runs with `restart_after_crash` off and `io_method` set to `sync`. On Windows its child processes are stopped first, and Postgres would replace them with new ones that keep the test run from ending.
- **Tests hash passwords at almost no cost** (`src/test/quick-passwords.ts`). Real hashing is slow on purpose, and tests sign in hundreds of people.
- **Whoever starts the development containers holds port 15431.** Two checkouts that create them at once make each other fail, and a port is free again as soon as its process is gone.

### Whether the app can be used

`/api/health` (`src/server/health`) says whether people can sign in, open and save. `/api/alive` only says that the process answers.

- **The image asks `/api/health`,** because Docker never restarts a container for being unhealthy. Whatever does restart them should ask `/api/alive`: the app refuses to start without its database, so restarting would make an outage longer.
- **Overwriting a row works on a full disk,** and so do other small writes that fit into space the tables already have. So the check also makes Postgres put a megabyte into a temporary file (`src/server/disk-space.ts`).
- **A worker that takes a question asks for that megabyte too.** On a full disk the row for a call was saved and the call paid for, but its answer couldn't be saved.
- **The write is committed,** because one that is undone doesn't wait for the disk as a save does. Its row in `settings` is its own, so it waits for nobody.
- **One query names every column and reads the first page of every table** (`every-column.ts`), so damage further inside isn't found. A view has no `ctid`. The name then means the empty one around it, and only the view's columns are checked.
- **Everyone who asks within 10 seconds gets the same answer,** also while it's still being found, because strangers may ask.
- **After 3 seconds the check hangs up** (`brief-transaction.ts`). A frozen Postgres can't keep to its own limits, and checks that wait for it would use up every connection. It never takes the last free one from people either.
- **The log quotes Postgres except about logins and connections.** Those messages hold names and addresses, so only their code is printed.

## What a page may load

- **Every page has a nonce, so none can be made while building** (`src/server/content-policy.ts`). It would have no nonce, and none of its scripts would run. Development makes every page afresh, so nobody would notice there.
- **`src/proxy.ts` leaves out `/api` and large bodies.** Next.js reads a whole body before it answers, so strangers could keep memory in use.
- **`next.config.ts` sends the same list without a nonce.** Workers follow the list of their own file, and a page that the proxy misses then runs no inline scripts instead of all of them.
- **Only the PDF reader may use WebAssembly.** Without it, some pages come out in slightly different colours, and Claude would be paid again.
- **Browsers get zod without its test for `eval`** (`src/components/zod-without-eval.ts`), because the browser reports the try as a break-in.
- **There's no `robots.txt` that forbids reading.** A search engine that may not read a page doesn't see the header that asks it not to list it, and some chat apps would show no preview.
- **The preview of a shared link leaves out the page's own address** (`src/app/layout.tsx`). For an invite, it would hold the code.
- **The code on a crash page never contains the error's message,** which could name a Fable or a person.

## Saving

The rules are in `src/components/studio/saving/autosave.ts`, which knows nothing of React, the network or floor plans.

- **A save without a reply is repeated exactly as it was,** even if there are newer changes. Nobody knows if it arrived. The Fable keeps the id of its last save, so a repeat is recognised instead of looking like a conflict with yourself.
- **The browser picks the id of a new Fable,** so a repeated request can't make a second one.
- **Another home gets another desk** (`desk.ts`), the object with everything saving needs. A late reply belongs to the old desk and can't touch the new home.
- **The revision is checked in the `UPDATE` itself** (`src/server/save-fable.ts`), so two saves can't both pass.
- **Leaving saves first and asks if that fails.** If someone leaves in a second way while that question is open, the first ends as if they had stayed.
- **A duplicate takes over what you change after pressing the button.** If it's refused, you're back in the original, and saving waits until you choose where those changes go. If your last changes can't be saved first, a note says that no duplicate was made, and stays: the next save often works seconds later, before anyone could read it.
- **If you change more while the other tab's version loads, it isn't shown** and you're asked again. Otherwise it would replace changes you never agreed to lose.
- **Changes without a pause are saved every five seconds,** or painting on and on would never be saved. While the day plays, a new time alone hurries nothing, because it never stops.
- **An uploaded file is copied when it's opened** (`document.ts`). A `File` only points at the disk, and can't be read again once it's moved.
- **Only a small save outlives its tab,** because browsers allow 64 KB for that. The question before closing is what protects people's work.
- **At 50 Fables a saved reading is refused too,** though it costs nothing, because its home would have no place.
- **The last view is kept in the browser only** (`src/components/fables/last-views.ts`). In the Fable, looking around would make a new revision, and a second tab would be out of date for nothing.
- **The address says which Fable is open** (`use-address.ts`), and the page of the studio looks it up among the Fables of that person. An unknown one leads to **Your Fables** without saying whether it exists.
- **The page brings the list of Fables along,** so the first picture already knows whether a home is coming. The sample would otherwise flash up at each visit.
- **Every page starts from one sample home, built once in each server process** (`firstHome` in `use-saving.ts`), because building and furnishing it took a large part of the time for a page. So a home is never changed in place, only replaced by a new one. **Open the sample house** builds its own, or the walls wouldn't rise when you come back from a sample you painted.
- **If the app doesn't answer, no other Fable is tried** (`use-arrival.ts`). It says nothing about that Fable, and each try can take long. For the same reason at most five are tried.
- **The id of a crashed Fable is noted by the crash page** (`crashed-fables.ts`), from a variable and not from React, because the studio is gone by then. A missing file after an update doesn't count, because the Fable isn't to blame.

## Undo and late answers

- **A step keeps the floors, the roof, the paint and the flooring from before and after it** (`src/components/studio/home-history.ts`), not how to reverse the change. A reading replaces all four at once.
- **A floor is recognised by the id of its picture,** not by its reading (`isDrawnIn` in `src/lib/home/home.ts`), because one picture can be read several times.
- **An answer never takes over from what someone did meanwhile** (`late-answers.ts`). A name is only replaced if it's still the old one. A reading goes to the floor with its picture, or waits in the list if an undo took that floor out.
- **Of several dropped files none is read,** because a reading costs money and the browser decides which file comes first.
- **Furniture stays where it was on the picture when a plan is read again** (`carryOnPicture`), because the new reading may have another scale or centre. The built-in plans of the sample are drawn on uncropped pictures, so their first new reading keeps places relative to the middle of the walls.
- **Changing the roof leaves the floors as they are** (`changeRoofs`), or the walls would rise again as in a new home.

## Actions

Everything that can be done to a home is a named action in `src/lib/actions`. The studio's buttons use the list, and so can anything else, in a browser or on the server: `performAction` in `perform.ts` takes a home, a name and an input it doesn't trust.

- **A change is a name and an input, not a function** (`HomeEdit`), so it can be sent, checked and repeated. Undo takes only names from the list, so a change that isn't in it doesn't compile.
- **A refusal is an answer, not an error.** It says why and names what is in the way, so that whoever asked can try another place. A wrong input is refused the same way and changes nothing.
- **Actions that only look at a home have the kind `look`,** the others `change`. What needs an open studio, such as the view, the camera, undo and redo, isn't in the list, because the server has none of it.
- **The name, the units and the sunlight are in the list but not in undo** (`isUndoable`). The studio's own fields still set them directly: half a name isn't a valid one, and the sun moves with every frame while the day plays.
- **Floors from a reading go through the list but aren't offered** (`readings.ts`). `ACTIONS` leaves them out, because anyone who could send a reading could make one up.
- **Ids hold as long as the plan.** Furniture keeps its own. A room is called after its name, with a number if the name is taken. A surface goes by its kind and place, like its paint. All of them belong to one floor, so an action names the floor too, by its height and not its place in a list.
- **Places are metres from the middle of the ground floor, on every floor.** Angles are in degrees, because people and models get radians wrong. Only the ids of surfaces hold places on their own floor, so read them as names.
- **A description never leaves something out without a word** (`leftOut`). A floor can hold 500 pieces, so an answer gives 100 at a time.
- **`find-free-places` rounds a place before it checks it,** so what it answers is accepted as it stands. It also keeps doors clear, which adding by hand doesn't ask for.
- **Whatever lines up by itself is described to a tenth of a millimeter and a thousandth of a degree,** and other furniture to a centimeter and a tenth of a degree (`tidy-piece.ts`). Cabinets are sold in inches, so whole centimeters left gaps and overlaps in a row, and in a slanted room a tenth of a degree is off by up to 0.9 mm a meter.
- **For cabinets, `find-free-places` gives the ends of rows first and then corners** (`places-in-rows.ts`). For a corner cabinet, corners come first, because the end of a row in the middle of a wall is rarely where it belongs. After those come places back to back with an island or in line with what stands below, then along the walls, and the last one stands free for an island.
- **`beside` puts a cabinet or an appliance at the end of a row by the id of its neighbor** (`beside.ts`). A row then needs no numbers and no question for each piece, so a whole kitchen fits into one `change-fable`. It uses the same joints as the mouse, but it's strict: if the place at the end is taken, it's refused and doesn't look for another one. It has only a left and a right side. The second row of an island, wall cabinets above a row, microwaves and hoods start with `find-free-places`. For the last two it gives the middle of a range first and then the wall cabinets they fit under.
- **The studio may bring its own words for undo** (`words`), such as "built the whole home", where it knows more than the action.
- **Taking a chosen floor off is called `remove-flooring`,** because `remove-floor` already takes out a whole storey. Its description says so, or a model could mix them up.
- **Areas of flooring have saved ids,** unlike rooms, because two of them can have the same finish and overlap. `change-flooring-area` takes all the corners of the new shape and not one corner by its number, which would point to another one after each change.
- **To add the edits of rooms or whole floors,** give each a file of actions made with `defineHomeChange` and add it to `HOME_ACTIONS` in `perform.ts`. Undo, the checks and everyone who uses the list then know it. Once rooms can be drawn, they need saved ids: one made from a name changes with the name.

## Drawing rooms and floors

The actions that draw work on a sketch in metres (`src/lib/draw`): walls, openings, outlines of rooms and stairs. It comes from the built floor and is written back as a plan of the kind Claude reads, so everything else works as before.

- **The first change pins all floors** (`fixed` in `saved-plan.ts`): their middle, scale and place in the house. Otherwise a new outer wall would move the middle, and with it the furniture and paint, and floors would be laid over each other anew.
- **`fixed` isn't in the schema that Claude answers with,** because that is part of the key under which readings are kept.
- **Walls follow the outlines of rooms** (`walls-around.ts`). Only walls beside a changed room are touched. A wall goes when no room uses it any more, and comes where a new edge has none. A side that was open before stays open.
- **Neighbours change in one call.** Rooms may not overlap, so a wall between two rooms could otherwise never move.
- **Openings and paint move to the wall that took the place of theirs** (`carry-openings.ts`, `carry-paint.ts`). If there's none, they go.
- **A chosen floor follows its room** (`carry-flooring.ts`). Where one room comes from several, the largest decides, even if it had the usual floor.
- **An area of flooring follows a room only if it lies in no other** (`rooms-under.ts`). Up to 10 cm of a neighbour don't count, because an area is often drawn to the middle of a wall. It moves only if the whole room did, with the same shape, and not if one wall moved. If the room was divided or joined, it stays.
- **A drawn floor has a `drawn` id in place of a picture,** so everything that tells floors apart by their picture still can. There's nothing to read again.
- **When a room is divided, both parts come from it,** and when two are joined, one comes from both. That is how paint, doors and windows find their new walls.
- **A room that moves as a whole takes its openings along,** but a door in a wall that a neighbour needs stays with that wall.
- **Corners closer than a wall is thick count as one line** when rooms are joined (`join-outlines.ts`), because plans that were read have small gaps between rooms.
- **A room called after its kind gets the name of its new kind** (`kind-names.ts`). Whether somebody typed the name isn't saved: a room named Bedroom 2 of the kind bedroom counts as not named. The id changes with the name, as with any new name, but furniture and paint go by place and stay.
- **When a terrace becomes a room, it gets walls all around** (`follow-outline.ts`). It had none, but not because somebody opened its sides.
- **Edges that moved leave their old wall behind, however small the step** (`reachOf`). Otherwise a room that is nudged by 5 cm would lose its walls bit by bit. A wall that a neighbour has a nearer one for goes too, or a room that moves away and back would end up with two.
- **A room without a door is a warning and no refusal** (`ways-in.ts`), because a room is always drawn before its door. An open side or stairs count as a way in. The assistant finds such rooms with `check-home`.
- **Stairs are written on both floors,** as a plan would show them, and refused if they run through walls or don't join.

### Walls by hand

- **A wall is chosen by the stretch between two corners** (`wall-stretches.ts`), not as it's saved, because one saved wall often runs along several rooms. Actions name a stretch by the spot in its middle, so there's no id to keep.
- **Moving a wall moves the edges of the rooms beside it** (`move-wall.ts`, `move-outline.ts`), and the rest is the same as for any changed room. Each new edge knows the old ones it came from (`was`), so a wall keeps its thickness, a side that was open stays open, and doors find their wall.
- **What somebody chose is saved with the wall** (`byHand` in `saved-plan.ts`): `line` for a wall that follows no room, `side` for outside or inside, and `thickness`. Later changes to rooms leave those alone. The rule for the others is in `sortOne`. Like `fixed`, it isn't in the schema that Claude answers with, and older plans don't have it.
- **A removed wall needs no mark.** The rooms still have the edge, and an edge without a wall is a side that was open before.
- **A free wall that comes to lie on the edge of a room becomes the wall of that room** (`settleBeside`). Otherwise there would be two walls in one place.
- **An outside wall between two rooms stays one** if it was one before, such as the wall to a garage. Only a wall that comes to stand between rooms turns into an inside one.
- **A porch gives way.** It's cut where a wall is pushed through it, because it has no walls to refuse with.
- **The limits are checked before a home is built** (`find-limit.ts`, `whenUsable`), so that a change is refused and not lost when it's saved.
- **Paint of a removed wall goes,** even if another wall of the room faces the same way (`isInPlace` in `carry-paint.ts`).

### Doors and windows by hand

- **Each reason for a refusal has a sentence of its own** (`opening-blockers.ts`): another opening, the end of the wall, or a wall that meets this one. What an opening already covers doesn't count, so one that Claude read too close to a corner can still be changed.
- **A new place gives way by up to 60 cm, a dragged end doesn't** (`staysPut`). If it did, the other end would move too.
- **The narrowest opening is `MIN_OPENING`,** because `buildPlan` drops narrower ones without a word.
- **An opening holds on to its wall** (`HOLD` in `place-in-wall.ts`). Where two walls meet, both are equally near, and it would jump into the other one.
- **The chosen front door is a mark on the opening** (`isFront` in `saved-plan.ts`), so it goes wherever the door goes and is gone when the door is. Like `byHand`, it isn't in the schema that Claude answers with.
- **The mark only counts while the door leads outside.** `findFrontDoors` puts it first among the doors that do. Moving the door inside takes the mark off. A room drawn in front of it leaves the mark, so the choice is back when that room goes.
- **A chosen door needs no room for the flight.** If the camera can't fly in there, the walk still begins behind that door. If something blocks the way in, it begins at the next door.
- **Copies of a door aren't front doors.**
- **Furniture in front of a door is marked but not refused** (`isInDoorway`). People may put a chair there, but should see it when a new door comes.

### Drawing by hand

- **The preview of a wall is the action itself,** done on the home and thrown away (`build` in `use-drawing.ts`). It takes a few milliseconds, and what you see can't differ from what you get. A new tool adds its kind of `Draft` and the action for it in `edit-for-draft.ts`.
- **The same goes for a room,** except while its shape is still open (`trace-outline.ts`). Then only the sides drawn so far are checked, because the line that would close the shape often runs through a room that the finished one goes around.
- **Areas of flooring are drawn on a board of their own** (`src/components/stage/areas`), with the drag and the outline of rooms (`use-draw-stroke.ts`). Only the check for overlaps is left out, because an area may lie across rooms and other areas.
- **A side of an area that goes on in the same line leaves a corner behind when it's dragged** (`reshape-area.ts`). So half a side can be pulled out, and a rectangle with one more corner becomes an L.
- **While an area is dragged, only the plan changes.** The home, and with it the 3D view in its window, gets the new shape on release, because the light has to be measured again for it.
- **A room added by its size goes where no door or window is lost,** if there's such a place. With the keyboard it's put down first and moved then, and what was lost wouldn't come back.
- **Arrow keys gather steps until a pause** (`step-keys.ts`), so that moving a wall, a room or a door is one step to undo. A step that would be refused isn't taken.
- **Everything drawn by hand is an action,** the same ones the assistant and connected apps use. So it can be undone, saved and refused in one way.
- **The empty sheet is the starter home** (`starter-home.ts`), shown without its one room. A home without rooms can't be built, and the first room replaces that one. This is also why nothing is saved before, and why undoing the first room leads back to the sheet.
- **A new floor that starts empty isn't in the home yet** (`use-new-floor.ts`), for the same reason. The studio shows an empty sheet over the next floor, and the first room draws the floor. Another floor, view or home, or closing the panel, drops it.
- **A floor taken out from between two others leaves its number free.** Saving, merging and paint tell floors apart by their number, so counting anew would mix them up. The house is stacked by order, so no gap shows, and a new floor can take the number.
- **A copied floor keeps the walls of the first one** (`copy-floor.ts`) and isn't drawn anew from its rooms, so open sides stay open. A front door upstairs or a window underground would lead nowhere, so they're left out.
- **Refusals are cut to their first sentence** (`short-reason.ts`), because the rest is advice for the assistant, in square metres.
- **The three homes to begin with are lists of actions** (`ready-homes.ts`), so they can't fall behind when the plan format changes.

## Connected apps

Other apps reach the Fables at `/api/mcp`. The tools are in `src/server/mcp`, signing in is in `src/server/apps`.

- **The tools are made from `ACTIONS`** (`action-tools.ts`), so a new action is a new tool. An action that takes something away needs `isDestructive`, so that the app asks first.
- **A connection is the row that holds the person's consent** (`oauth_consents`). Each request looks for it, and a token without one is worth nothing. Disconnect, a block, a new password, deleting the account and turning sign-in off delete the row. A save and the worker lock it as they lock a session, so neither goes on after it's gone.
- **Tokens are random text and stored as hashes.** Better Auth's own MCP plugin makes signed ones, which stay valid until they expire and need a key in the database.
- **A refresh token works once, and using it again ends all of them.** Better Auth can keep the last answer for a repeat, but then the database would hold working tokens. An app that loses an answer has to be connected again.
- **An app is told to ask for every right** (`admit-app.ts`), because most ask only for what the refusal names. The person takes rights away on the consent page.
- **Nothing an app registers is ever opened by the server.** Fields with addresses of keys or notices are refused, or a stranger could make the server call any address.
- **An app picks its own name,** so the consent page says so and shows where the answer goes.
- **What an app asked for waits in a cookie while the person signs in** (`asking-cookie.ts`). It's too long for `next`, and its signature could run out meanwhile.
- **The route never looks at cookies.** Another website could otherwise act through a visitor's browser.
- **The whole answer is read before a request's turn ends.** Older clients get a stream, which would start before the work is done and get around the limit of three at once.
- **The picture of a floor is drawn from the walls, not from the upload** (`draw-plan.ts`). The app may not open pictures, only the worker may, and an upload could hold a name or a street. The drawing also shows today's furniture, and its numbers stand for the ids in the text beside it.
- **Searching the stores gives an `item` that `add-furniture` takes as it is,** so a model copies it and doesn't put one together.

## The assistant

A message waits in Postgres (`assistant_messages`). A worker makes one call to Claude for it. If Claude wants actions, the message says so, the browser does them on the open home and sends back what came of it, and the message waits for the next call. No request stays open for minutes, and the web app never asks Claude.

- **The browser does the actions,** not the worker, because the open home is newer than the saved one and may never be saved as it is. So only the tab that sent a message acts for it. Other tabs only follow it.
- **A message belongs to a person, a Fable and a round.** Results for another round, for other wanted actions or from someone else are refused. The browser checks before every action that the Fable is still the open one (`perform-all.ts`), and the assistant ends with the stage of its home.
- **A call is written down before it's made and never repeated.** If a worker disappears, the message has failed. A tab that doesn't report within 3 minutes ends it too (`end-forgotten.ts`).
- **The 20 calls are counted on the server.** Then the message is paused, and only **Go on** gives it 20 more.
- **An offer isn't a deed.** The tools for reading again, opening and deleting put a button into the panel (`bench.ts` has no way to do the deed itself). It runs only when the button is pressed, and is gone after a reload.
- **Names and notes are data.** The home is sent as JSON inside a tag that its text can't close. That and the instructions make obeying them unlikely. That nothing bad can follow comes from the tools: they reach only the open home, which undo restores, and buttons.
- **The studio's own tools are apart from `ACTIONS`** (`src/lib/assistant/studio-tools.ts`), because they need an open studio.
- **One message is one step in undo, even if the person changed things in between** (`addStepOfMessage`, `merge-homes.ts`). Their changes become steps of their own below it, worked out as if the assistant had done nothing. Undoing the message then takes only its part back. If both changed the same thing, the person's change stays. A piece the assistant added goes, even if the person moved it. Two pieces can overlap afterwards, if the person used a place that the assistant had cleared.
- **Stop counts at once in the browser and is told to the server after it,** together with the steps that weren't reported yet. The worker looks for it every second and ends the call. A message that never reached the server goes back into the field.
- **A picture of the plan is drawn for Claude** (`plan-picture.ts`), with ids on the rooms and light colors, instead of taken from the screen. It works in every view and without 3D. At most 5 go into one message, because each is sent again with every call.
- **The steps are quiet for screen readers.** Only the finished answer is announced, from a place outside the panel, so it's also heard while the panel is closed.
- **It starts from one plain room** (`starter-home.ts`), because a home without walls can't be built or saved yet. It replaces that room.
- **Its homes are checked by code** (`check-home.ts`), not by Claude: someone walks from the front door through every room, without the furniture and with the same steps as on a walk (`reach-rooms.ts`). Sizes are what a room needs to be of use, not building rules.
- **What an action answers is worded in `src/lib/assistant`** (`run-action.ts`), so that `npm run eval:homes` tells Claude the same as the studio does.
- **Sonnet 5.6 answers,** because Anthropic keeps what Opus 5.6 gets for at least 30 days.

## Keys, focus and screen readers

- **Buttons at the end of their list are marked as disabled but stay enabled,** because a disabled one loses the focus.
- **Rings and tips follow Tab and the mouse, not only `:focus-visible`** (`use-pointing-mark.ts`). Browsers show the ring of a clicked button as soon as any key is pressed, such as W after a click on **Walk**.
- **I J K L turn the view because they go by place** (`shortcuts.ts`): the same shape as W A S D for the other hand, on QWERTY, QWERTZ and AZERTY. The letters for tools go by what's printed.
- **Only single characters can be switched off,** because speech programs type those by mistake, but never Ctrl or Esc.
- **The plan is an `application`** (`PlanKeys.tsx`). In any other role, NVDA and JAWS keep the arrow keys for reading. What can only be read stays outside it, because they can't browse inside.
- **Esc and then Tab leaves the plan,** as in code editors. With 500 pieces, Tab alone would be a trap.
- **Forward is where the person looks, not up on the plan,** so the same keys do the same after a change to **Walk**.
- **The nudges of a piece up to a pause of 0.6 seconds are one change to undo** (`nudge.ts`), or twenty taps would take twenty undos.
- **When the browser takes the mouse back, nobody asks why** (`use-mouse-let-go.ts`). Esc, another window and our own `freeMouse()` all send the same event. If the furniture window or an action is open by then, the piece stays in hand. Otherwise the hand is emptied.
- **An Esc within 0.3 seconds of that belongs to the same press** (`wasJustEmptied`). Some browsers send the key and the event, in either order, and others only the event. One press must not empty the hand and end the walk too.
- **After a piece is chosen on a walk, the focus goes to the bar and not back to the button that opened the window,** because the Enter that puts the piece down would press that button again.
- **With single keys off, the buttons for the piece you look at stay on the page while you look at none** (`PieceInView.tsx`). Otherwise the focus would be lost between two pieces.
- **The middle button is stopped at `mousedown`** (`use-no-autoscroll.ts`), because that's when a browser starts to scroll by itself.
- **On a walk, a change between green and red isn't announced,** or a screen reader would talk with every step. The reason is said when someone tries to put the piece down.
- **A question gives the focus to the answer that changes nothing,** so a second Enter deletes nothing.
- **The menu for a wall opens when the right button is let go, not on `contextmenu`.** Linux and macOS send that event as the button goes down, and dragging with that button moves the view.
- **The server leaves out hints that can go away.** It can't know whether they were used, and they'd flash up at each visit.
- **Panels scroll in a box inside the one with the background.** With both on one box, Chromium left out a strip of the 3D view.
- **In a very small window, what's behind an open panel is hidden, not only covered** (`low-window.css`), or Tab would go on to buttons nobody can see. The furniture panel only turns see-through there while the plan is in use, because a hidden control can't take the focus back.
- **Esc first hides the tip of a tool, and only the next Esc closes a panel** (`use-tip-dismissal.ts`). A tip can cover what someone who magnifies the screen wants to read.
- **Parts on the plan picture differ in shape, not only in color** (`FoundParts.tsx`), and have white around them to stand out on a dark photo.
- **Panels are solid, and only bars are glass.** Behind small text the colors of the home made stains, however much they were blurred.
- **The page has `inert` until React is running** (`DropArea.tsx`), because clicks until then would be lost.

## Tools, wheel and bar

- **Every tool is written once** (`src/components/studio/dock/*-tools.ts`), and the panel, the bar at the bottom, the search and the wheel take it from there. So its name, its key and the reason why it's off are the same everywhere.
- **The tools panel isn't there on a walk.** The mouse belongs to the view then, and a panel would ask for it back with every click.
- **An action on the wheel that opens a dialog frees the mouse, and closing the dialog takes it again** (`use-mouse-handover.ts`). A browser allows that without a click only if the page let go of the mouse itself. After the person's own Esc it needs one, so the walk then says **Click**.
- **The wheel has two rings instead of twelve parts** (`grouped-wheel.ts`). Six parts can be hit by direction alone. An open group holds on until the mouse is back near the middle, because the way to its outer parts crosses its neighbors.
- **The wheel chooses when the button is let go, not when it goes down.** Otherwise the release would reach the view behind it and paint a wall.
- **The bar keeps whole pieces, not their kinds** (`hotbar.ts`), so a cabinet comes back with its size and style. It's checked with the schema of saved furniture, and if it doesn't fit, the bar starts afresh.
- **On a walk, the numbers belong to the bar and not to the views.** M and Esc leave a walk, and nobody goes from a walk to a walk.

## Building the home

- **Positions are metres on the floor:** x runs right and z runs down the page. An angle of 0 looks down the page, and positive ones turn left.
- **Rooms may be traced along the middle of their walls or their faces, and walls are sometimes wrongly marked as outer.** So much code measures what lies beside a wall instead of trusting the reading.
- **A home is 0.5 to 200 m long, or it's refused as misread.** The roof and the furniture are worked out on a grid, and an estimated width of 1e100 m froze the page.
- **Walls traced in pieces are joined across an opening,** which otherwise has no wall to sit in. Wall ends move only along their own line, so walls stay straight.
- **Every reading is centred on its own walls,** so nothing in it says where a floor sits over the next. `src/lib/house/align.ts` tries every shift that puts one outside wall on another.
- **A plan cuts its stairs off at a zigzag line,** so the bottom comes from the lower plan and the top from the upper one. A stair to a floor nobody drew is left out if it starts over another stairwell, where it would close the way up.
- **A wall read straight across a staircase is cut** (`clear-ways.ts`), because beam lines and cut-off marks get traced as walls.
- **A stair that turns back gets two corners at its landing** (`lay-out-turns.ts`). It's often read with one point there, and both flights then ran at a slant with wedges of air beside the walls.
- **Flights and landings are widened to the walls beside them** (`fit-stairs.ts`), on either floor. The width read from a plan is a few centimetres off, and you could look into the basement through what was left.
- **Floors are lined up by their stairwell walls** when at least two of them agree (`settle-shift.ts`), and those walls are then made to share one face on every storey (`even-walls.ts`). A few centimetres between storeys show as ledges and slits all the way up a stairwell. The landings of stairs above each other are lined up too (`line-up-landings.ts`).
- **The last flight ends at the wall it arrives at** (`stop-at-wall.ts`), or its top step runs on through the door.
- **Between two flights side by side stands a wall** (`dividers.ts`, `around-walls.ts`): low beside the upper flight, and closed down to the floor where a wall carries on from it. The floor above opens over both lanes, or a thin strip of it hangs in the air. Short panels close what's left where a flight runs past the end of its wall.
- **The underside of a flight is closed with plaster, and boards run along its walls** (`flight-faces.ts`, `skirting.ts`). Open steps from below ended in a zigzag against the ceiling.
- **No stair face may be flat** (`dividerFaces`). One face without an area makes the light worker refuse the whole home, which then keeps its even light.
- **A window beside a landing sits as high above it as other windows sit above their floor** (`raise-windows.ts`), and it goes on into the storey above when it has to. A plan doesn't say how high windows sit, and squeezed under the ceiling it came out as a slot at your feet. The upper wall keeps its part apart from its own openings (`fromBelow`), or changing that floor would save a second window. Where the wall above has no room for it, and beside a flight, the window is only moved clear of the steps.
- **The rim of a wall is cut only where a flight runs through that wall** (`rim.ts`). Uncut, it stuck out of the top step as an edge. Cut across the whole stairwell, it left the tops of the walls bare. Inside a stairwell it stands a hair in front of the walls and laps over them, because the bright hidden end of a wall shone through the joint as a thin line. The panels between flights lap over the walls beside them for the same reason (`around-walls.ts`), and their sloping top is one face, or it changes tone halfway.
- **Walls above each other in a stairwell share one light map** (`join-surfaces.ts`), or each storey shows as a band. They're cut at the edges of the opening (`wall-cuts.ts`) and joined only inside it (`shafts.ts`): a shared map that reached past the opening let light from the next room or the floor below glow through.
- **The thin sides of a door or window frame take the light of its front** (`fold-lips.ts`). Most of such a side is inside the wall, so its own light came out black or white.
- **Only a canvas that's ready is redrawn from outside it** (`redraw.ts`). The renderer starts late, and `invalidate()` fails on one that hasn't: now and then a home couldn't be shown.
- **Every spot of the floor belongs to one room** (`floor-pieces.ts`). Where rooms were read on top of each other the smaller one wins, and what no room covers gets the floor of the nearest, as do the slivers left of a room that's mostly a stair opening. Bare plaster showed beside kitchens otherwise.
- **The house is lowered around someone who walks; they aren't lifted** (`Lifted.tsx`). Whatever floor you're on lies at height 0, which reflections and fog rely on.
- **No two surfaces may lie in the same place,** or they flicker through each other as you move. That explains most odd offsets of a few millimetres.
- **Floors and ceilings are cut into pieces that share every corner** (`join-seams.ts`). A corner in the middle of another piece's edge leaves a crack, and single dots of the basement shone through.
- **A roof is made of simple ones that run into each other** (`src/lib/house/roofs.ts`), and what hangs below a ceiling or into a storey above is cut away. On a steep roof, boards reached through the ceiling as white beams.
- **An unseen roof keeps the sun out of the rooms** (`findRoof`). It stops short of the walls' outer faces, because an overhang would shade them like eaves the home may not have.
- **The roof over a plan is worked out once and kept with that plan** (`findRoof`), so a plan is never changed in place: a changed one is a new object. It's let go together with the plan.
- **A roof remembers an unusual pitch once another is chosen** (`unusualPitch`). A document may say 7.5 in 12, and the list only offers whole numbers.
- **After a change of the roof, the house is only shown from outside, not moved there** (`use-look.ts`), so every way out of the page leads back to your place.
- **Plans don't say which door is the front one** (`src/lib/plan/front-doors.ts`), so it's a guess until somebody chooses. Of two doors alike, the narrower wins, because the wide one is often a patio door.
- **The front door blocks nobody.** It isn't in the lists of what stands in the way, so it can't shut anyone in.
- **Paint is saved by its place and kind, not by the number of its wall** (`coats.ts`). If a later version builds the plan differently, paint whose wall has moved is left out instead of landing on another.
- **A chosen floor is saved by the middle of its room and its storey** (`src/lib/plan/flooring`), beside the paint and not in the plan. The id of a room changes with its name, and a plan is what a reading gives. A room without an entry has the usual floor, so homes saved before there was a choice look the same.
- **Areas of flooring are in the same list as the floors of rooms,** and are told apart by their corners. So saving, undo and copies treat both alike, and homes saved before there were areas open as they are. The order of the list decides which area lies on top. When two tabs are merged, areas go by their id (`areas.ts`), and what the other tab changed wins.
- **Areas are cut out of the floor and not laid over it** (`lay-floors.ts`), or the two would flicker. They're cut into convex parts first, because `cutOut` can only take out convex holes. They come after `floorPieces`, which gives the ground under inner walls and doorways to the rooms, so a doorway in an area is covered too.
- **One finish in one room is one shape, however many areas have it,** because each shape has its own patch on the shared sheet of light. Where an area ends within a room, the corners are passed on to the shapes of all rooms (`joinSeams`), or thin gaps would show where they meet.

### Walking and flying

- **Walking moves in hops of 5 cm,** so a slow frame can't carry anyone through a thin wall. A step that ends over a drop is refused, which does the work of railings.
- **Finding the rooms nobody can reach takes steps of 11 cm** (`CELL` in `reach-rooms.ts`). Larger ones are much faster, but lose rooms behind narrow doors.
- **You change floors a little later than halfway,** so standing on the stairs doesn't switch back and forth.
- **The flight avoids furniture even while it's hidden,** so nothing lands on you when it appears. It keeps 15 cm from walls (`CAMERA_GAP`), because the camera sees through anything closer.
- **Where you are is kept outside React** (`src/components/stage/pose-store.ts`), because it changes with every frame.
- **A kept place is found again by its storey and on the picture** (`carry-place.ts`). Undoing a basement moves every floor down in the list, and a new reading can move the middle of the house.
- **Coming back to a place may overlap a wall by one hop** (`stay-or-step-aside.ts`). Walking itself leaves people up to 4 cm too close in tight corners, and they would move each time.
- **Pressing the floor of the plan puts you there, but dragging walks you.** With a walk to every press you'd get stuck at the first wall.

## Furniture

- **`furnish` uses fixed rules and nothing random,** so a plan always gives the same layout. A Fable whose furniture nobody changed stores none.
- **The first change copies all the furniture on show** (`floor-to-arrange.ts`), because the rules might place the rest differently around the changed piece.
- **An arrangement is measured from the middle of the plan.** A change to `buildPlan` that moves the walls would leave saved furniture behind, and `pieces-in-home.test.ts` guards that.
- **Furniture can't cut off part of a home if it never closes a ring** (`runs.ts`). A new piece splits the floor just when it touches the same run of walls and furniture in two separate places. Squares would miss narrow or slanted passages.
- **Only sixteen places are tried for each piece,** because checking that nothing gets cut off is the slow part.
- **What belongs together is placed together** (`together.ts`), because the best place for the first piece often leaves none for the second.
- **Distances near a limit are measured again with `Math.hypot`** (`isShorterThan`). Comparing squares rounds differently, and where many places score the same, one rounding moves a piece.
- **Only the piece that is changed is checked.** Otherwise one in a bad place, as after a new reading, would stop all other changes.
- **Pieces may overlap by 2 cm** (`footing.ts`), because kitchen rows stand flush and rounding must not turn them red.
- **A turn that doesn't fit waits 0.9 seconds before it goes back.** Against a wall 45 degrees never fits, but 90 often does.
- **During a drag React does nothing** (`take-hold.ts`). The 3D view overwrites the corners of that one piece in the shape that holds all furniture.
- **On a walk, a wall in your line of sight stops the piece** (`place-ahead.ts`), with the 2 cm that lining up leaves in **Plan**, or none for a cabinet. Otherwise a look at a wall would always be red.
- **"You're standing there" isn't in `arrange`,** because **Plan** allows furniture on the spot where you stand.
- **A piece in hand on a walk is still in the home** (`WalkHand`). It's only hidden, and left out of what blocks the way. So putting it back is no change, and putting it down is one.
- **Any other change to the home puts a held piece back** (`use-new-pieces.ts`). After an undo or a new reading, its number and its old place may belong to something else.
- **A piece may always go back to where it was, even if that place is refused.** A new reading can leave a piece in a wall, and picking it up must not trap it in your hand.
- **A picked-up piece waits for 0.01 radians or 2 cm of movement** (`glide.ts`), because a click shakes the mouse. Without that, two clicks would move the piece a little.
- **For the piece you look at, a wall that starts at the floor hides what's behind it at any height** (`piece-ahead.ts`), so nobody moves furniture through a window. Above doors only the lintel does.
- **Directions on a walk count from the longest wall of the room,** so a piece can stand straight in a slanted room. A step goes to the next of the sixteen, not 22.5 degrees on, and so straightens a piece that Q or R turned a little.
- **The angle is set when a piece is chosen, not when it appears in hand.** The next copy also appears in hand, but has to keep the angle of the one before.
- **Scrolling is added up, except for a single jump of 50 pixels or more** (`scroll-steps.ts`). That's a click of a wheel, and some systems send less than 100 pixels for one. A touchpad sends a stream of small steps, which would spin the piece.
- **What was searched for in the furniture window is kept in `HomeStage`** (`use-browsing.ts`), because a photo takes the whole panel off the page.
- **A new piece gets a random id,** because a number would come back after an undo.

### Kitchen cabinets

- **The sizes on sale are written once** (`cabinets.ts`), and the models, the panels and the assistant read them there. A saved cabinet is only checked for a sane size, so a size that is no longer sold doesn't make a home unreadable.
- **A cabinet is built at its size and never stretched** (`src/components/stage/cabinets`). With `fitTo`, frames and gaps would grow with the width, and the handles would count as depth.
- **Only the handles and the front of the countertop stick out of the size.** Placing, walking and the light count with the size, so a row of cabinets stands flush.
- **Doors say which way their grain runs** (`grain` of a `Layer`), because `layTexture` would turn it sideways on a door wider than it's high.
- **A new style isn't checked for room.** It changes no size, and a cabinet in a bad place must not keep the others from changing.
- **The style chosen last is only kept in memory** (`use-cabinet-style.ts`). After a reload the last cabinet of the floor gives the style.
- **A design by AI leaves cabinets where they are,** like the other kitchen fittings.
- **Pieces only collide where their heights overlap too,** by more than 2 cm (`isLevelWith`). Everything but wall cabinets, microwaves and hoods has its bottom at 0, so for the other furniture nothing changes.
- **A wall cabinet, a microwave or a hood needs wall behind its whole back, over its whole height** (`hanging.ts`). A window leaves a gap there and the wall above a door doesn't, so neither needs a rule of its own.
- **A wall cabinet only blocks the way if its bottom is below 1.8 m.** Higher ones, such as one above a door, can be walked under.
- **A saved cabinet without a `bottom` stands on the floor.** Homes from before wall cabinets have only such ones. A server from before then can't read a floor with a wall cabinet on it.
- **On a walk, the mark of a wall cabinet that can't stay is drawn on the floor.** At its own height it would be out of sight when you look down.
- **The arrow keys keep a wall cabinet on its wall.** A step away from it would only be refused.
- **The arrow keys don't line cabinets up.** A step is 10 cm and lining up reaches 15, so a cabinet could never leave its row.
- **Cabinets leave no gap to the wall** (`gapToWall`), because it would show behind a countertop. Nothing flickers: there's no skirting, and the back and the wall behind it face each other, so neither is drawn where they touch.
- **A cabinet goes to the wall that moves it least, not to the nearest one** (`snap-to-wall.ts`). A narrow one in a corner is nearer to the wall at its side. The wall it already faces away from gets a head start of 15 cm, so a row doesn't turn at its end.
- **Every cabinet has a left and a right end, and a left one only meets a right one** (`cabinet-joints.ts`). The left end of a corner cabinet is at the front of its square, turned by 90 degrees. So a row around a corner needs no rule of its own.
- **Kitchen appliances line up by themselves too** (`linesUpByItself`). A gap of 24 inches for a stove leaves no room for error, and a stove dropped a few centimeters off was refused.
- **A new cabinet in hand is square to the room under it until someone turns it** (`use-carry.ts`). Square to the page, the first cabinet of an island in a slanted room stood askew, and the rest of the island followed it.
- **A gap of less than 3 inches in a row gets a filler** (`fillers.ts`), because cabinets come in steps of 3 inches and rooms don't. From 3 inches on, a wider cabinet fits.
- **Fillers are worked out when furniture is put down and never saved,** like the sides of countertops. Collisions, lining up and walking don't know them, so a cabinet counts with its own size, and saved homes need no change.
- **One of the two cabinets draws the filler:** the lower one, then the shallower one, then the one whose right end is at the gap. So no gap is filled twice, and a base cabinet beside a tall one carries its countertop on.
- **Only a left end and a right end with their backs in line count as one row.** Whatever stands across or back to back, such as an island, keeps its gap, and so does a cabinet beside the front of another one. Fridges, ranges and the other appliances have no such ends.
- **A filler is solid from the back to the frame,** not only a strip in front. Otherwise the slit would show from below a wall cabinet and from the back of an island.
- **A filler follows a wall that isn't square to the row.** It's measured at the back and at the front, and left out if either is 3 inches or more.
- **A dragged cabinet loses its filler at once** (`movedTo`). If its neighbor draws the filler, that stays until the cabinet is put down.
- **The sizes were checked against two makers** on 28 December 2026: Aristokraft's specification book of 2016 and KraftMaid's page about sizes. Aristokraft has every width and every height in the table, though not each with each. Only the tall cabinet of 12 inches is missing there, and KraftMaid has it. Aristokraft's base cabinets are 35 inches high, KraftMaid's 34.5 as here.
- **On a wall, the wall decides how far out a cabinet stands, not its neighbor.** The simple fridge and stove stand 2 cm out, and a row would carry that on.
- **A wall cabinet that fits nowhere stays on its wall, in red,** instead of following the pointer. Away from the wall it could only be refused, and for the wrong reason.
- **Each base cabinet draws its own part of the countertop** (`countertop-shape.ts`), so one that's dragged away takes it along and nothing has to be rebuilt during a drag. It ends flush at the sides, or neighbors would overlap.
- **The countertop counts in the height of a cabinet, but isn't saved in its size.** `toShownPiece` adds it, so whatever hangs above has to start at 36 inches.
- **Flush countertops share one patch of measured light** (`countertop-rows.ts`). With one each, the light jumped a little from cabinet to cabinet. Patches are only made when furniture is put down.
- **Only the free sides of a countertop get a rounded or chamfered edge** (`countertop-sides.ts`), or there would be a groove between flush tops. The sides are worked out when furniture is put down, so a cabinet keeps its shape while it's dragged.
- **The grain of a countertop runs along the row,** also on a cabinet that's deeper than it's wide. On a corner base it turns with the row.
- **A backsplash is saved in the countertop** (`backsplashes.ts`), so a new dishwasher takes it from its neighbor too. In `restyle-cabinets` it's a field of its own, because a countertop is replaced as a whole, and a new stone would take the tiles away.
- **Where its tiles go is worked out when furniture is put down and never saved** (`backsplash-panels.ts`), like fillers. A dragged piece loses its part at once (`movedTo`).
- **Tiles are counted from a fixed line on the plan, not from the cabinet,** so the pattern goes on from piece to piece, and adding a cabinet doesn't move it. Patterns repeat every 24 inches along the wall, or every 24√2 when their tiles stand at 45° (`repeatAlongWall`). They needn't repeat upwards, because they are counted from the countertop. Hexagons repeat every 4√3 inches when turned by 90°, and never at 45°, so they don't have that angle. Any other angle wouldn't repeat along the wall at all.
- **Herringbone at 0° is drawn at 45°** (`LEANS`), because that is how people know it, pointing up.
- **An angle that a pattern doesn't have is kept but shown as 0°** (`turnShown`), so going from subway to hexagon and back doesn't lose it.
- **Tiles are flat faces 2 mm in front of the grout,** not blocks as in a shower, or a kitchen would have several times the triangles. Smaller tiles were left out for that, and because their grout would flicker. So hexagons are 4 inches wide, and herringbone has the size of subway tiles. On Low, where nothing smooths edges, grout speckles a little from far away.
- **`restyle-cabinets` takes a backsplash along the whole countertop itself** (`backsplashEdits`), instead of trusting the assistant to name every cabinet. It takes only what should change, or "darker grout" would lose the color of the tiles. The assistant reads the backsplash of each piece in the description of the home.
- **On a walk, the backsplash is chosen from the wheel on a cabinet,** not by pointing at the tiles. A wall without tiles has nothing to point at, and a click on the wall already means something with paint in hand. **Backsplash** comes first in its part of the wheel, so that **Move** stays straight ahead.
- **A backsplash is only 5 mm thick,** because the glass of the mirror above a vanity is 8 mm from the wall.
- **The backsplash along one wall shares one patch of measured light** (`runs`). With one for each piece, the tiles changed color from cabinet to cabinet. Its tiles are ceramic like a basin, so they are kept apart from the bowls (`splashPatches`).
- **"Use for all" from a wall or tall cabinet leaves countertops alone,** because its panel doesn't show one.
- **Cabinets only stand back to back away from a wall** (`cabinet-joints.ts`). Otherwise one would line up with a cabinet on the other side of a thin wall.
- **A cabinet leaves the wall 30 cm out,** and other furniture lined up with Alt 50. Lining up is always on for cabinets, so they need an easier way out of a row.

### Wall ovens and cooktops

- **They're parts of a cabinet, not pieces of their own** (`built-ins.ts`). An oven cabinet gets the doors, color, fillers and lining up of the others, and nothing has to stand inside something else.
- **`builtInsOf` alone decides what a cabinet has.** Everything that makes, changes, shows or sends a cabinet goes through it, so a cooktop can't stay behind without a countertop or at another width. An oven cabinet that doesn't say what it holds gets an oven and a microwave.
- **The fields are optional,** so cabinets saved before stay as they were. A server from before can't read a floor with an oven cabinet. It can read one with a cooktop, but it leaves the cooktop out and loses it when the floor is saved.
- **A cooktop lies on the countertop,** and nothing is cut out. Its underside is hidden and its top is 6 to 8 mm higher, so nothing flickers. Its burners in the model and in Plan come from `burner-spots.ts`, like those of ranges.
- **It rises above the size of its cabinet,** by up to 4 cm, as handles stick out in front. Placing and walking don't count that.
- **All ovens are 28.5 inches wide,** also in a cabinet of 33 inches, where the strips beside them are wider. The heights of ovens, controls and microwave are written once, and the drawers and doors take what is left.
- **The finish goes through `restyle-appliances`,** also for cabinets, so one finish for a room is one step to undo. "Use for all cabinets" only passes on the style.
- **The name says that a base cabinet has a cooktop,** because the assistant knows a home by the names in it.
- **The sizes of ovens and cooktops were compared with Whirlpool's guides** on 29 December 2026. Openings for ovens of 30 inches are 28½ wide, and about 28 high for a single one, 50 to 52 for a double one and 41 to 43½ with a microwave. Here they are 28, 52 and 43. Cooktops are about 21 inches deep, as here, but a real one is as wide as its cabinet or slightly wider. Here it's an inch narrower, so it never lies over the cabinet beside it. No guide was looked up for the oven cabinets.

### Kitchen appliances

- **The sizes on sale are written once** (`appliances.ts`), and the models, the panels and the assistant read them there. A saved appliance is only checked for sane numbers, so a size that is no longer sold doesn't make a home unreadable.
- **An appliance is a kind of its own, not a cabinet.** It has a finish instead of a style and no filler, and only a dishwasher has a countertop. The simple fridge and stove stay, because automatic layouts use them. They're built from the same parts at their own sizes (`simple-appliances.ts`), not from the kit, and their handles stick out in front too. The stove's top and the upstand behind it line up with those of the simple counters.
- **It's built at its size and never stretched** (`src/components/stage/appliances`), and only handles and knobs stick out, in front. So a range stands flush between two cabinets.
- **It leaves no gap to the wall,** as a cabinet doesn't. Otherwise its back would be 2 cm out of line with its row.
- **The burners in the model and in Plan come from one place** (`burner-spots.ts`), so both show as many.
- **Changing from a fridge to a range starts at 30 inches,** and back at 36. Otherwise the first range would be as wide as the fridge before it and be refused in the usual gap. Between two fridges or two ranges the width stays as near as it can.
- **"Use for all" only passes on the finish.** A cooktop, a side for the hinges or a countertop belongs to one appliance.
- **A new finish isn't checked for room,** as a new cabinet style isn't.
- **A server from before appliances can't read a floor with one on it,** as with wall cabinets. One from before dishwashers can't read a floor with a dishwasher. After going back to an older version, such a home can't be opened until the newer one runs again.
- **The sizes were compared with what makers and shops list** on 29 December 2026, for models by Whirlpool and GE, though not with every maker's specification sheet. Most are within an inch or so. The depth of 30 inches for a side-by-side fridge is that of a counter-depth one: standard ones 33 inches wide are 35 to 36 deep. The one freestanding range of 24 inches that was found is lower and less deep than here, and for a slide-in range of 36 inches no listing was found.
- **A dishwasher draws its own part of the countertop with the code of the cabinets** (`straightTop`). `hasCountertop` counts it in, so rows, free edges and light treat it like a base cabinet, and `toShownPiece` adds the thickness to its height.
- **The countertop of a new dishwasher is worked out when it's put down, and then saved** (`put-down.ts`). So it comes out the same with the mouse, on a walk and from the assistant, and it doesn't change when the dishwasher is moved or its neighbor goes. While it's in hand, `showingAt` in `showing-in-hand.ts` shows the one it would get, as it does with the height of a microwave. One that was chosen before, or taken away with null, is kept.
- **"Use for all cabinets" names the dishwashers in the same `restyle-cabinets` action,** so it's one step to undo. They only take the countertop from it.
- **A gap beside a dishwasher gets no filler,** as beside other appliances. Its size fills the usual opening, so a row closes without one.
- **The sizes of dishwashers are those of the opening, not of the machine.** On 29 December 2026 they were compared with specification sheets. Bosch's SHP53EM5N is 23 9/16 inches wide, 33 7/8 high and 23 3/4 deep, for an opening 24 wide and 24 deep. GE's 18-inch PDW1800 is 17 5/8 to 18 wide and 32 1/2 to 35 high. Bosch's 18-inch SPE68B55UC is only 32 1/16 high, for lower countertops.
- **A microwave or a hood is centered above a range before anything else is tried** (`over-range` in `cabinet-joints.ts`). It reaches 30 cm for that instead of 15, because a hood is often wider than its range, and lining up its sides with the cabinets next to it would win otherwise.
- **`arrange` decides how high a microwave or an under-cabinet hood hangs** (`height-to-hang.ts`), so Plan, a walk, the assistant and other apps agree. Put under a wall cabinet, its top meets the bottom of the lowest one over its middle. The middle counts and not the whole width, because a compact microwave next to the seam of two cabinets must not jump to the lower one.
- **The height only changes when the piece itself is put somewhere.** It's saved with the piece, so a cabinet that's moved or removed leaves the microwave where it hangs. One that was flush and leaves its cabinet goes back to the usual height. A height from the panel stays, unless the piece is moved under a cabinet. A duplicate starts with the height of its original.
- **A chimney hood never follows a cabinet.** Its chimney needs the wall up to the ceiling.
- **How far a chimney hood reaches is worked out and not saved** (`heightWhenHung`). It goes from its bottom to `WALL_HEIGHT`, so hoods from before this reach the ceiling too, and it stays right when the hood is hung higher or lower. The saved 36 inches are the shortest it can be: hung so high that they don't fit, it's refused. Hung at its usual 60 inches it's 38.4 high, within the 38¾ of the KVWB600 below. Hung lower it's longer than that one goes, which isn't refused.
- **A microwave or a hood blocks the way like a wall cabinet does,** below 1.8 m. Both are less deep than a range, so they take no room in front of it.
- **A server from before microwaves and hoods can't read a floor with one on it,** as with the first appliances.
- **The sizes of microwaves and hoods were checked against makers' sheets** on 29 December 2026. Whirlpool's guide for the WMMS5630 has 29⅞ by 17⅛ by 16 inches without the handle, and 66 inches from the floor to the cabinet, as here. Broan's sheet for the BUEZ2 has 30 and 36 by 6 by 17½ inches, so the hood here is 2½ inches deeper, and it hangs 18 to 24 inches above the cooktop. KitchenAid's guide for the KVWB600 has 30 and 36 by 19¹¹⁄₁₆ inches and a height of 24⅝ to 38¾. It asks for 24 inches above an electric cooktop, as here, but 27 above gas.
- **Two of those sizes have no sheet behind them.** The low microwave that was found, Whirlpool's WML55011, is 30 inches wide and not 24, and the microwaves of 24 inches that were found are about 17 inches high. No sheet was found for a chimney hood of 48 inches.
- **Doors are one skin with rounded edges** (`panel.ts`), not blocks. Those of fridges and dishwashers also bulge a little toward the middle, as real ones do, because flat steel reflects a single spot of the room and looks like gray paint.
- **What is behind the glass is only drawn on it.** The window of an oven is a darker sheet a few millimeters behind its border, with racks as thin lines. A real inside would cost far more triangles and light for something nearly black.
- **Every clock shows 10:08,** as in shop pictures. The segments are flat faces (`clock.ts`), so they need no picture of their own.
- **A side-by-side fridge always has a water dispenser,** and no other fridge does. Nothing about it is saved.
- **White and black fronts are enamel** and use the finish of ceramic, so they shine more than painted cabinets.
- **A range has about 1,800 to 6,800 triangles,** depending on its burners, and other appliances have 500 to 1,200. An oven cabinet may have 1,000 more than other cabinets.
- **The pictures of appliances aren't drawn by `make-furniture-pictures.ts`.** Their shapes are in `src/components`, which scripts may not import. They were made once with the same rasterizer, as those of cabinets were.

### Glass showers

- **A glass shower is a kind of its own** (`fitted-shower`), next to the simple shower, which automatic layouts use. The sizes on sale are written once (`showers.ts`), and a saved shower is only checked for sane numbers, as an appliance is.
- **Which sides have a wall is worked out and never saved** (`shower-sides.ts`). It's done where a floor is furnished and where a piece in hand is shown, so a side changes when the shower or a wall moves, and an old answer can't be stored.
- **A side counts as walled if there is wall behind 80 percent of it, within 8 cm.** The wall must reach from the bottom of the shower to its top. A short piece of wall missing at the front of an alcove is normal, and half a wall isn't enough to hang tiles on.
- **Any window or door behind a side makes it glass,** however small. Tiles over a window would take light from the room without anybody having asked for it.
- **The tiles are drawn out to the wall across the gap.** Alcoves on read plans are seldom exactly 60 inches. The size of the shower stays the one on sale. While it's in hand the gap isn't closed, so the shape isn't built again at every step.
- **It leaves no gap to the wall,** as a cabinet doesn't, so the 2 cm of other furniture don't show behind the tiles.
- **`fixedSide` is the side of the fixed glass, seen from the front.** With a hinged door it's the side of the hinges. The valve and the head go on the tiled side by the fixed glass, else on the other tiled side, else on the back.
- **The glass is a mesh of its own** (`ShowerGlass`), because the rest of the shower is opaque and stays in the shared drawing of furniture. It follows the same place, also when dragged and in hand.
- **It doesn't use `GlassMaterial`.** That one is for windows: it reflects one wall at a time and looks out at the sky. The glass here is a sheen over what is behind it, as in the store. A trial in a tiled room came first. The room showed through it in the model, on a walk and in a photo, on Low and High, by day and night, and in a wall mirror on High. On Low no mirror reflects.
- **It has one material for all showers,** so its shader is built with the others when a walk starts, also in a home without one.
- **It takes shadows but casts none, and doesn't count as blocking light.** Without taking shadows, the panes glowed from sun that a wall holds back.
- **An entrance that is too narrow becomes a hinged door** when the size changes in the panel, and when the assistant or another app adds or swaps in a narrow shower. `restyle-showers` refuses it instead, with the reason, because there the entrance was asked for.
- **An AI design leaves it in place** (`place-design.ts`), as it does with cabinets and appliances.
- **On a walk its parts block, not the whole** (`way-blocked.ts`): the glass, the tiled sides and the bench. The entrance is free, also where a door is drawn. A bathtub with a shower still blocks as a whole.
- **Nobody is put into a shower.** Arriving, going to a room and stepping aside take it as closed (`closeShowers`), so it's never chosen as the most open spot of a small bathroom. Whoever walked in stays there, and in **Plan** a person can be dropped inside. Other furniture keeps away from its whole size.
- **A server from before glass showers can't read a floor with one on it,** as with the first appliances. After going back to an older version, such a home can't be opened until the newer one runs again.
- **The sizes were compared with makers' specification sheets** on 29 December 2026. DreamLine's SlimLine bases for three walls come in 32 by 32, 36 by 36, 48 by 36, and 60 by 32 and 36 inches, with a threshold of 2¾. Kohler's K-1974 is 48 by 36, and Acri-tec's 60245A and Hamilton's SB7236 are 72 by 36. Kohler lists sliding doors 74 and 82 inches high for its base, so 78 lies between them. Hinged doors found in shops are often 72, so theirs stand lower than here.
- **Some sizes have no sheet behind them.** Bases of 42 by 42, 54 by 36 and 60 by 42 were only seen in search results. The other combinations of width and depth weren't found or weren't looked up, among them 48 by 32, 72 by 32 and 72 by 42. No sheet was found for a hinged door in an opening of 32 inches.
- **The picture for the panel isn't drawn by `make-furniture-pictures.ts`,** as those of appliances aren't.

### Shower benches

- **A bench is an optional part of a glass shower** (`shower-benches.ts`), so showers saved before have none and keep their shape. Its sizes are written once there, and the model, the mark in Plan and the check for room read them.
- **`withBenchThatFits` alone decides whether it stays.** Everything that makes, changes, sends or shows a shower goes through it. So a smaller size takes the bench out in the panel, in a swap and from the assistant, and a saved one without room isn't shown. `restyle-showers` refuses a bench without room instead, with the reason, because there it was asked for.
- **Room to stand is counted inside the tiles and the glass.** They take up to ¾ inch at each side and at the back, and 2 inches in front. A shower 32 inches deep has less than 30 left, so it gets no bench, even if it's 60 wide.
- **For a bench along one end, the entrance gives way.** `fixedSide` becomes the side of the bench, or the other one with a hinged door, so the bench always stands behind fixed glass. If only `fixedSide` is changed, the bench moves over instead: whatever was chosen last counts.
- **A corner bench leaves the entrance alone,** because it stands at the back, about 10 inches or more behind the glass.
- **The valve and the shower head give way to any bench.** They never go on the wall at its side. If the other side isn't tiled, they go on the back, in the middle of what the bench leaves free.
- **The name says that a shower has a bench,** because the assistant knows a home by the names in it.
- **A server from before benches can read a floor with one, but leaves the bench out** and loses it when the floor is saved, as with cooktops. Its actions refuse the field. So all servers should be replaced before anyone chooses a bench. A page that has been open since before loses it in the same way until it's reloaded.
- **The sizes were compared with these sources** on 29 December 2026. Kohler's bathroom planning guide asks for a seat 17 to 19 inches above the shower floor and at least 15 deep. Schluter's data sheet for its shower system lists benches of 48 by 16 and 38 by 11½ inches, and triangular ones of 24 by 24 and 16 by 16, all 20 high. The International Residential Code (P2708.1) asks for 900 square inches and at least 30 inches between finished surfaces. It was read as quoted by Building Code Trainer, not in the code itself.
- **Some of it has no source behind it.** No sheet was found for a bench only as long as a shower of 36 or 42 inches is deep. That the 30 by 30 inches must be free beside a fixed bench is our reading: the quoted rule only names folding seats. Some guides ask for 34 or 36 inches instead.
- **A bathtub with a shower takes no bench.** `withBenchThatFits` takes it out, so a shower that is swapped for one loses its bench, and the panel offers none.

### Bathtubs with a shower

- **A bathtub with a shower head is a `fitted-shower` with a tub,** so it shares placing, tiles, frames and actions with glass showers. The simple bathtub stays, and automatic layouts go on using it.
- **The tub is saved in `entrance`,** as `tub`, `tub-screen` or `tub-sliding`, and not in a field of its own. A server from before it doesn't know these values and refuses the floor. It would have dropped an unknown field without a word, and the next save would have turned the tub into a shower for good. Showers saved earlier need no change.
- **Release it to all servers before anyone places one,** or first release a version that only reads it. After going back to an older version, a home with such a tub can't be opened until the newer one runs again.
- **`fixedSide` is the end of the shower head, the tap and the drain,** and of the fixed screen. The head doesn't move to another wall by itself, as it does in a glass shower, because the end was chosen.
- **Without a wall at that end, a pipe that stands on the tub carries the head.** Refusing the place would make a tub in the middle of a room impossible, and drawing it on another wall would go against the chosen end.
- **A side without a wall stays open.** Only the front can have glass, because screens and doors for tubs are sold for the front.
- **A size given by the assistant or another app becomes the nearest one on sale,** for a glass shower too. A swap between the two would otherwise leave a tub 36 inches wide, or a shower 30 deep. The panel does the same.
- **`restyle-showers` doesn't turn one into the other,** because the size would have to change as well. It refuses, and names `swap-furniture`.
- **A swap keeps the middle of the piece,** as every swap does, so a longer tub can be refused where a shorter shower stood against a side wall.
- **The inside of the tub is one patch for the light in a room,** as a basin is. Its slopes face many ways, and as patches of their own they showed jagged edges.
- **The sizes were compared with makers' specification sheets** on 29 December 2026. Hydro Systems' Sydney comes in 60 by 30, 60 by 32, 66 by 32 and 72 by 32 inches, all 20 high. Kohler's K-20201 is 60 by 30 and K-1957 is 60 by 32, 19 and 21 high, and K-848 is 66 by 32 and 16½ high.
- **Two sizes have no sheet behind them.** 66 by 30 was only seen in a shop, and 72 by 30 wasn't found.
- **The top at 78 inches has no sheet behind it either.** Doors and screens for tubs that shops list are 58 inches high, and stand on a tub of 20.
- **The picture for the panel was drawn once,** as that of the glass shower was.

### Products

- **Browsing goes through our own routes,** so the catalog's token never reaches a browser.
- **A product's details show the small pictures of the results,** which stay sharp enough up to 2x. Only denser screens load the full size (`StorePicture.tsx`), because 400 pixels look soft there.
- **The app only requires what it reads from the catalog** (`src/server/catalog/answers.ts`). The two are updated separately, and the app refuses a whole answer if a required key is missing. So the catalog can only stop sending a key once no app in use requires it.
- **Products with a model of their own are found by store and name, not id** (`src/components/stage/products`). One store lists every fabric as a product, so an id would find one of 90 beds.
- **Felix Rug is drawn with its long side as the width** (`felix-rug.ts`), as the catalog lists every rug. Its thickness follows the rug's size, so only its width and depth decide whether the pattern fits. The runner is too narrow for it and gets the usual rug.
- **A product taller than the room is refused, not shortened** (`isThroughCeiling` in `footing.ts`). Drawing it lower would show a size that nobody sells. The rule is part of the check of every place, so the store window, dragging, swapping, the assistant, connected apps and designs all follow it.
- **It counts what is really above the piece** (`ceilings-over.ts`): the ceiling, the roof of a porch or the floor of the next storey. So a parasol of 2.6 m may stand on a terrace, and a tall lamp in a room that is open to the floor above.
- **A product that was saved under a ceiling before this rule stays, and still goes through it.** Taking it out or changing its size would alter a home that nobody touched. **Plan** marks it red, its note says that it's too tall, and `describe-home` gives `isInBadPlace`. It can be removed, or swapped for a lower one.
- **Some sizes don't mean what they say.** The Kova armchair's height leaves out its back cushion (`statedHeight`), and the listed size of a chair sold with its ottoman isn't the chair's.

### Their own 3D models

- **Products are lined up for a model when furniture is saved** (`lineUpPlaced`), after the answer is sent, so a catalog that is down can't hold up a save. The open home asks again for products that have never been lined up, which covers older homes and a catalog that was down. One product isn't asked for twice within an hour.
- **The files come through our own address** (`openModelFile`), because a page may only connect to us. A request names a product and a file, never an address. The address comes from the catalog's answer and has to lie among its published models, so nobody can make the server fetch anything else.
- **The names of the files come from their content,** so browsers keep them for good. A new model has a new name.
- **The page asks less and less often** (`model-library.ts`), only while something is missing and the page is seen, and stops after a few hours. A damaged file isn't loaded twice.
- **Walking, placing and the light count with the product's size, never its shape.** Otherwise a home would change when a model arrives. Only a lamp's light does change then, because it has to come from the lamp's own shades.

### Bathroom vanities

- **A vanity is a type of cabinet, not a kind of its own** (`vanities.ts`). So it gets the doors, countertops, fillers and lining up of the others. What only it has is in one optional field, `vanity`, so cabinets saved before stay as they were.
- **It has a panel of its own, "Bathroom",** because nobody looks for a vanity among kitchen cabinets. It shares the making of a cabinet with "Cabinets" (`making-cabinet.ts`). Glass showers are in the same panel, and `KindForm.tsx` keeps the tiles in place while the choices below them change, so the focus stays on the tile.
- **The width decides how many basins there are,** two from 54 inches on. There's nothing to choose, so no 24-inch vanity with two basins can be saved.
- **`sectionsOf` alone divides the front,** and `basinSpots` puts the basins over the doors. The model, the mark in Plan and the mirrors all read them, so a basin never stands over a stack of drawers.
- **It always has a countertop** (`withNeededCountertop`), because the basins hang in it. One saved without gets the first one when it's shown.
- **The countertop has real openings** (`slab-shape.ts`), unlike under a cooktop, because you can see into a basin. The bowl starts 5 mm outside the opening and at the underside of the slab, and the cabinet below has no top. So no two faces lie on each other and nothing flickers.
- **A bowl is lit as part of the countertop** (`furniture-patches.ts`). By the way its faces point, it would be split into five patches of measured light, with jagged edges between them.
- **A spout doesn't count as the top layer** when flush countertops share their light. Otherwise the row would share the light of the taps.
- **`mirrorsOver` hangs a mirror over each basin,** at most 0.76 m wide, and none where a wall cabinet or anything else hangs. Dragging a wall cabinet counts too, so a mirror comes back when it goes.
- **A double vanity has about 2,200 triangles,** a single one 900 to 1,400. Other cabinets stay below 1,000, not counting ovens and cooktops.
- **A server from before vanities can't read a floor with one on it,** as with oven cabinets. After going back to an older version, such a home can't be opened until the newer one runs again.
- **Most sizes were checked against makers' sheets** on 29 December 2026. KraftMaid's specification book of 2016 has vanities 31½ and 34½ inches high and 21 deep, sink bases from 24 to 39 wide, one of 36 with 15 inches of drawers on the left or right, one of 48 with two pairs of doors, and one of 60 with 12 inches of drawers between two pairs of doors. Kohler's sheets have a cutout of 17 by 14 inches for the oval basin K-2210 and a bowl of 17¼ by 13 for the rectangular K-2882.
- **Two layouts have no sheet behind them:** 48 inches with 18 inches of drawers on one side, and 72 inches with 18 between the basins. KraftMaid's 48 has drawers on both sides. For 72 inches only shop listings were seen, about 22 deep, not a specification sheet.

### Medicine cabinets

- **A medicine cabinet is a type of cabinet too** (`medicine` in `cabinets.ts`), so hanging, lining up, the hinge and the color came for free. No field was added: the width decides whether it has one mirror or two (`hasOneMirror`), so there's nothing that could be missing in a saved home.
- **It hangs but leaves no room below** (`leavesRoomBelow`). `hangs` is about needing a wall, and `isWallCabinet` about being a wall cabinet of a kitchen. Only under the latter do microwaves and hoods line up.
- **Its mirrors are meshes of their own** (`CabinetMirrors.tsx`), because all furniture is one shape with one material, and only a flat box with `MirrorMaterial` can show the room. So they have to follow the piece while it's dragged, and hide while it's in hand on a walk. A new piece on its way in Plan has a set of its own (`ComingFurniture.tsx`).
- **Only one plane of mirrors shows the room at a time** (`WallChoice`), because each one draws the room once more. Two medicine cabinets side by side share a plane and both show it. A usual mirror beside them hangs about 10 cm further back, so one or the other is gray, depending on where you stand. Photos have no such limit.
- **The usual mirror makes way by the same rule as for a wall cabinet** (`mirrorsOver`), and only where the two overlap. Its thin frame doesn't count, so homes saved before keep their mirrors.
- **It keeps a whole style, but only its color shows.** `styleToShare` and `restyledFor` let nothing else through in either direction. A new cabinet takes its first style from the last cabinet that isn't one of these, because their doors and handles were never chosen by anyone.
- **It starts 48 inches above the floor.** A countertop is at 36 inches and a tap reaches about 7 above it, so 5 stay free. Kohler asks for at least 3.
- **A server from before can't read a floor with one on it,** as with vanities. So a release replaces every server before anyone can place one, and after going back to an older version, such a home can't be opened until the newer one runs again. No migration is needed.
- **Five sizes have makers' sheets behind them,** read on 29 December 2026. Kohler has 15 by 26 (K-CB-CLC1526FS), 30 by 26 with two doors (K-CB-CLC3026FS) and 24 by 30 with one (K-99007). Ketcham's Tri-View series has 24, 30 and 36 by 30 (SM-2430, SM-3030, SM-3630). On the wall they are between 4¾ and 5¼ inches deep, so ours are 5.
- **Three sizes have no sheet behind them:** 15 by 30, 24 by 26 and 36 by 26. The nearest to the second is Kohler's 25 by 26, which has two doors. That 36 by 30 has two doors isn't on a sheet either: Ketcham's name suggests three.

## Drawing the home

- **Frames are only drawn when something changes.** Whatever starts a movement calls `invalidate()`. The first frame after a pause counts as an ordinary one, or its long gap would make you jump.
- **Shadows are only redrawn when something that casts them changes.** For every frame of a walk they doubled its cost.
- **The browser can take the graphics card away,** and a `WebGPURenderer` can't go on after that, so `StageCanvas` starts a new canvas. Chromium gives the reason `destroyed` even when nobody destroyed anything, so `when-lost.ts` asks the device itself.
- **After a crash of its graphics process, Chromium blocks 3D for about two minutes.** That's why the message asks for patience.
- **A software stand-in for WebGPU counts as none** (`create-renderer.ts`), because WebGL 2 on the real card is far quicker.
- **TSL's `Fn`, `If` and `Loop` are renamed where they're imported,** because the lint rules want functions to start with a small letter.
- **A walk builds the shaders of the whole home at its start** (`early-shaders`). Three.js builds each when it first comes into view, which froze the picture for up to a quarter of a second.
- **Only one thing builds shaders early at a time** (`take-turn.ts`). Two calls of `compileAsync` share their state in three.js, and one fails. On WebGL 2 it never ends if a shader goes away meanwhile.
- **Materials and shapes carry what they may need from the start,** such as single-dot pictures, fog and `lightSpot`. Adding one later would make every shader again.
- **The walls are drawn twice, first as distances alone** (`createRisenOutline`), so the card skips the costly colours of what they hide. The same didn't help for floors or furniture.
- **A piece in hand on a walk is drawn twice, first as distances alone** (`nearestFacesOnly`). Otherwise its back and its insides would show through its see-through front.
- **An empty hand on a walk still draws a piece, shrunk to nothing** (`SeeThroughPiece.tsx`). That way its shaders are built with the others at the start, and the first real piece doesn't freeze the picture.
- **The piece in hand is drawn apart from the furniture,** so the light in the rooms is worked out once it's put down and not with every step. A picked-up piece keeps its light until then, but not its shadow or its mirror.
- **The pictures of simple furniture are drawn by our own small rasterizer** (`scripts/furniture`), because Node has no graphics card. They're files because the panel also has to work when 3D can't start.
- **All furniture is one shape with one material,** with its colours and finishes on the corners. Add new finishes at the end of `FINISH_NAMES`, or make `models.json` again.
- **A store product with its own model is a mesh apart from that one shape** (`store-models`), because it has a picture of its own. Its usual shape stays in the whole, shrunk to nothing where it's drawn and in full where the light is worked out.
- **What differs between two models is set for each mesh** (`piece-uniforms.ts`) and not in the material, so all of them share one shader. That shader and the picture are on the card before a model is shown, or the picture would freeze.
- **A model in hand has its colours on its corners** (`shape-in-hand.ts`), like all other furniture, so it needs no shader of its own.
- **Models, sky data and the denoiser are text,** because the comment check refuses files it can't read.
- **There is one 3D view in all modes.** In **Plan** its frame only gets small, so nothing is loaded or compiled again.
- **Only the drawing of the walls rises.** The plan always has full-height walls, so walking and sunlight need no special case. The clock starts with the first frame drawn, and a stall counts for a tenth of a second at most.
- **`three` stays below 0.188,** because `postprocessing`, which `@takram/three-atmosphere` asks for, needs it to.

### Keeping it quick

- **The studio's first load has no three.js in it,** so the library is usable sooner. `scripts/check-first-load.ts` fails the build if an import brings it back. A home opened by its address asks for the stage at once (`StudioFrame.tsx`), or three.js would start downloading later than before.
- **The whole house stays in the scene, unseen, while one floor is shown** (`KeptWhenHidden.tsx`), because making its shaders again held everything up. It takes in changes only when it is shown again. It is not taken out of the scene, because a change of quality has to reach its materials.
- **While you move, a second, softer picture is drawn** (`Picture.tsx`), with buffers of its own. Changing the size of one set held everything up for up to 1.4 seconds.
- **On a slow machine, the next step down is worked out from how late frames are** (`src/lib/pace.ts`). One that doesn't make frames quicker is undone, because the screen may simply run at 50 Hz.
- **Frames must be slow twice in a row before anything changes,** because nothing is given back until the page is reloaded.
- **A still view is drawn 16 more times and averaged** (`steady-picture.ts`), outside React Three Fiber's loop. Any frame of the loop therefore means that something changed.
- **Ambient occlusion is our own effect and not `N8AO`** (`corner-shade.ts`), which cost about three times as much on an integrated card. An effect that needs a full-size pass of its own brings that cost back.
- **Ambient occlusion comes back at once after a move.** Fading it in would draw a row of full frames, which could be taken for a slow machine.

## Light

- **Browsers don't say which side of the equator a time zone is on,** so `src/lib/southern-zones.ts` lists the southern ones. A city on the other side would put the noon sun in the wrong half of the sky.
- **React never sets the date field while a date is typed** (`DateField.tsx`). Firefox forgets the parts typed so far, even if the value is the same.
- **The sky's brightness follows the plain sky of the same hour,** because the real range is far too wide for a screen. The sun is far dimmer than the truth, which would drown the glow around windows.
- **The sky isn't drawn for a sun below -4.5 degrees.** Its data gets too coarse there and would jump.
- **On High a shadow gets softer the further it is from what casts it** (`soft-shadow.ts`). It's set on `shadow.filterNode`, which three.js doesn't document: if an upgrade drops it, shadows go back to one edge without an error.
- **An unseen sheet under the ground keeps the sun out of the basement.** The ground can't cast shadows itself, because it would shade itself in stripes.
- **The film curve leaves colours alone until they get bright** (`film-color.ts`), because people choose paint here. AgX faded it, and the full Khronos curve made it darker than picked.
- **Skies and backgrounds are run through the film curve backwards first** (`before-film.ts`), so they keep the colour they were chosen for.
- **Only what gives off light may glow** (`light-glow.ts`). A white wall can be brighter than the sky, so a mark in the picture's opacity says what does: 0 for glass, 2 for a lit shade.

### Light in the rooms

- **Light is stored on surfaces, not at points in the air** (`src/components/stage/indoor-light`). With three.js's `LightProbeGrid`, a sealed room got half the light of the sunny one next to it.
- **Each point remembers which points it sees, not how bright they were** (`gather.ts`). After a new sun, paint or color of a floor, the light is only added up again, in about 30 ms. A new or reshaped area of flooring changes which surfaces there are, so then it's measured again (`haveSameShapes`). That goes for a color too if two shapes of one room become one by it.
- **What a ray sees may depend only on the home, never on how the search is built** (`home-tracer.ts`). Where two surfaces lie in one place, the one that faces the ray is seen, and then the one with the smaller corners. But a place counts as inside a wall if any of them says so (`mayBeInside`), or thin edges beside doors turn dark. With any rule that depends on the search, one more chair could change what a ray sees at the other end of the house.
- **After an edit, only rays that touch what came or went are followed again** (`changes.ts`, `home-rays.ts`). All others must see what they saw before, so the light is exactly what tracing the whole home gives, however many edits came before. For the same reason the turn of a point's rays comes from its place on its own surface, not in the atlas.
- **The box that rules out a lamp holds the points where they really are** (`earlier-lamps.ts`), and the ends of their rays beside the lamp. A point may be moved 24 cm each way to stand in the open (`openPlace`), which is far past a narrow wall end. A box around the surface alone once missed a small thing standing there.
- **An edit is compared with the last lit home under the same roofs** (`known-homes.ts`). Moving furniture keeps `house.roofs`, but a change to the plan makes new ones, and then all is traced. If that home has far more or fewer triangles, all is traced too. If too much of the light turns out to have changed, the one worker asks for the others (`needsHelp`).
- **Points stay 3 cm from edges, and what isn't measured gets half the even light.** Otherwise the foot of a wall glows, and slivers along edges show white.
- **Only a change of the home's shape may make its surfaces again,** because a new surface has no light until all of it is worked out. So parts of a floor look at what they need and not at the whole floor.
- **What the points of the last three homes see is remembered while the page is open** (`known-homes.ts`), because finding it takes many seconds and people go back and forth between model and walk. It's used again only if every corner, surface and lamp is the same. The workers still stop with the walk: one that rests keeps hundreds of megabytes that it only needed while tracing.
- **Indoors the exposure is five times as long by day, and the same in every room.** In 27 rooms we tried, that made white walls about as bright as on Low. What isn't measured, such as the sky, is divided by it.
- **Doors and frames get light but don't block any** (`blocksLight`). A point between a frame and the corner of the room was nearly dark and showed as a smudge.
- **A piece's surfaces are grouped once for each model, before it's turned** (`furniture-patches.ts`). In the finished shape, rounding would group a few of them differently each time a piece moves.
- **A store product's own model takes its light from a box of its size** (`light-boxes.ts`), blended by which way each spot faces. Its thousands of triangles would need far too many points. The boxes block no light and exist before a model does, so its arrival doesn't start the light again, unless it's a lamp.
- **A lamp's shades are found by their thickness** (`store-models/shades`), because a model is one mesh with one picture and doesn't say which part is the shade. The model is filled in as small cubes. What is more than about half as thick as its thickest part, and doesn't stand on the floor, is a shade, so poles, arms and feet drop out. Colour isn't used: shades come in every colour, and so do feet.
- **A wrong guess still gives light.** If only something on the floor is thick, such as a paper lantern, all of it glows. If nothing is, the upper part does.
- **A product lamp has three lights at most** (`fewer-lamps.ts`), because every light is traced to every point near it. The two nearest become one until three are left. It stays in the brighter of the two shades, because a spot between them may lie inside the pole, which would keep the light in on a photo. All shades glow, however many there are.
- **A product lamp blocks no light in the rooms.** Its usual shape is what the light is worked out with, and that would stand in front of the shades of its model.
- **A lamp's model waits for the light under way** (`light-keeper.ts`), or each one that arrives would start the first light of a walk again. After that, only the lamps have changed, so most of what is known stays.
- **The usual lamp may be stretched as far as it takes** (`standInFor`), unlike other furniture. It looks odd at some sizes, but a block would give no light until the model is there.
- **Lamps have a finer sheet of light than daylight** (`lamp-sheet.ts`), because a lamp's shadows are sharper. Close to a lamp the light levels off, or the wall would be as bright as the shade.
- **Ceiling lamps belong to the house and not to the furniture** (`src/lib/house/ceiling-lamps.ts`), so nothing is saved for them, and homes with changed furniture have them too.
- **On Low, lamplight is a colour added in the shader,** not a light in the scene, because photos read those and trace the lamps by themselves.

### Reflections

- **One picture, drawn from below the floor, serves every floor** (`room-reflection.ts`), because all lie at one height. Floors at any other height don't reflect.
- **What a reflection leaves out moves to a layer that only the sun sees** (`view-layers.ts`). If it were hidden, the sun would light up the hall below through its missing walls.
- **At most one wall gets a mirror picture** (`wall-choice.ts`), the one that fills most of the view. Another takes over only if it's half as large again, or two alike would keep swapping.

## Materials

- **Materials are painted by code on the processor** (`src/lib/textures`). Photos use another renderer on their own graphics device, so they need real pictures and not shaders.
- **Pictures are tinted to the plain colour by their measured average,** so a recipe can mix any colours and the home stays as bright.
- **Each chosen floor has one material for its kind and color** (`floor-coverings.ts`), shared by all rooms that have it and kept until no room does. Laying another makes only that one, so nothing else flashes.
- **Each row of boards starts further along than the last** (`SHIFT_PER_ROW`). Photos don't have the shader that varies the boards, and without this their ends would form one line.
- **The roughness picture has four channels, though only green is used.** With two, the tracer turned the walls yellow.
- **Yarn and grain are coarser than real ones,** because true threads are finer than a pixel from 1 m away.
- **Carpet shows its pile by dark gaps and not by bright tips** (`carpet.ts`), because a white floor by day is as bright as the screen gets. Its tufts are 11 mm wide, more than real ones, so that they still show from where you stand.
- **Metal counts as paint until the picture of a room is there,** because it would have nothing to reflect.

## Photos

- **The photo is traced from a copy of the scene** (`src/components/stage/photo`), because the tracer rewrites shapes. Pictures on them are shared and must not be disposed of.
- **A photo is traced briefly and then denoised** (`denoiser.ts`), because 600 samples took minutes and still left grain. If the denoiser fails, the photo starts over with those 600.
- **Weave and wood grain are put back afterwards** (`relief.ts`), because the denoiser smooths bumps away. It never takes more than half of a dot's light, or grain makes black dots.
- **We wrap the denoiser ourselves,** because the tracer expects an older `oidn-webgpu`, where a failed pass is only logged and the photo would wait forever.
- **`three-mesh-bvh` is overridden for drei,** which pins an older version than the tracer needs.
- **Each photo gets its own graphics device, destroyed afterwards.** Disposing of the renderer alone leaves its memory in use.
- **Each photo is saved with the id of the account that took it** (`photo-store.ts`), and those from before that are deleted. Nobody can say whose they were, so nobody may see them.
- **Each person has 20 places, and nothing limits all of them together.** Making room in someone else's album would delete their photos without a word.

## The furniture catalog

These are about `services/catalog`. [Its README](../services/catalog/README.md) says what it does.

- **Addresses are checked as part of connecting** (`src/net.ts`). A store controls its links, redirects and DNS, and could change its answer between a check and the connection.
- **A 200 without any addresses isn't an empty shop.** "Checking your browser" pages look like that.
- **Two bare numbers are read with the longer one as the width,** or as the depth of something you lie on, because the text doesn't say which side is the front.
- **A size that a page shows for one option belongs to that option** (`src/option-sections.ts`). Floyd writes a section for each size of a bed and names the option only in the page's code (`restrictions`). A section that leaves an earlier choice open is ignored: "The Floyd Bed In Color" gives the same heights for Original and Lift Off, which differ by 7″.
- **A bed sold with its mattress gets no size from those sections,** because Floyd repeats the frame's, which is lower than the set.
- **An extendable table counts at its closed size.** Burrow labels the other one "Extended Dimensions", so the one under "General Dimensions" is closed. An extended size on its own is left out.
- **An adjustable height counts at its tallest setting, or at its lowest if the tallest is over 250 cm** (`readHeight`). The app's walls are that high (`WALL_HEIGHT`), so change both together. Settings in between may not exist, because some stands only lock in steps, but both ends are sure to. If the lowest is too tall as well, the app refuses the product.
- **Only markup gives such a range** (`minValue` and `maxValue`). A range in text still gives no height, because it can also mean a choice of sizes. On 29 December 2026 none of the sample pages and product lists saved from our five stores (`test/fixtures`, 12 products in the lists) had a range of heights in either form, so there was no wording to write a reader for.
- **"D" is a depth unless the store calls the table round** (`src/dimensions/round-table.ts`). Sunpan writes "35.50D x 16.25H" for a diameter, and others write the same for a depth. A table that isn't called round in its title or text keeps an unknown width, because a wrong size is worse than none.
- **Seven products of the trial had no complete size** (#389). This is where the stores state them, as read on 29 December 2026:

  | Product | Where its size is |
  | --- | --- |
  | Carta Side Table (Burrow) | In its table of dimensions, beside the size of its tray. |
  | Harvest Extendable Dining Table (Burrow) | In its table of dimensions, closed and extended. |
  | Floyd Bed (Original) | In text, in one section for each size. |
  | Tall Shelf (Floyd) | Not on its page, in its pictures or in the text of its assembly PDF, and it has no description either. Only the page of The Shelving System, another product, gives sizes for a tall shelf. |
  | Jane Dining Chair, Delancey Stool, Thompson Canopy Bed (Maiden Home) | Not in the store's product list. Its product pages refuse bots, so we don't know what they say. |

- **Most of Floyd's other gaps aren't wordings.** Sectionals and shelving systems have a size for each configuration, which isn't an option in the product list. Single pieces of a sectional state no size on their own page, the upholstered beds list two sizes for one option, and rugs state no thickness.
- **The rule whose match ends last names the product** (`src/taxonomy`), because in English the last noun names the thing. The earlier rule wins a tie, so keep specific rules first.
- **A lamp or mirror whose name doesn't say where it goes has an unknown mounting,** and the app leaves it out. Guessing "floor" would put pendants on the ground.
- **Tags are ignored.** Stores tag pillows "Sofas" so that people find them there.
- **A price of zero means no price.** Stores print 0.00 for things you configure first.
- **Reading a store again only writes what changed** (`src/ingest/save-listings.ts`). Writing a product's text again would rebuild its search words, the slowest part of saving.
- **The publication gate runs in the transaction that made the change, with the products locked.** Otherwise two workers could publish different halves of an update. Products are always locked before their pictures.
- **`published` is never cleared,** so a home still opens after the store drops a product.
- **Taking a picture moves its next attempt into the future.** That keeps other workers off it, and frees it if the worker dies.
- **A picture that `robots.txt` refuses is tried again,** as after any other failure, because a host may refuse everything for a while. The migration that gives earlier refusals another chance waits ten minutes: a worker of the old version may still be running, and would refuse them for good again.
- **A refused `robots.txt` says nothing about a single page,** so it counts as a failure and not as a rule. Otherwise a short block during a long reading would mark the rest of the product pages as read.
- **Postgres can't save a NUL or half an emoji** (`src/storable.ts`), and one of them would stop a store's whole import. They are taken out where a store's answer is read, so that an id stays the same everywhere.
- **Switching a store off takes its lease away** (`src/ingest/sync-sources.ts`). Otherwise a reading under way would publish its products again.
- **`OFFSET 0` keeps a narrow search narrow** (`src/read/search-sql.ts`). It makes Postgres check the options of each product in the category, instead of every option in the catalog.
- **Without a token, requests from browsers are refused,** because any website can make a visitor's browser call their own computer.
- **The worker for 3D models has its own token,** because it runs on someone's own computer. If that token leaks, it can't read the catalog or fill the queue.
- **A job for a 3D model belongs to a product and the photo it is made from** (`src/models/model-picture.ts`). The choice is worked out in SQL each time and isn't stored, so it can't be out of date. If another photo is chosen, a started job is never handed out again, and asking again makes a new one.
- **The photo is judged by its edges** (`src/images/backdrop.ts`), at 48 by 48 pixels. In a furnished room something nearly always touches the edge, and in front of a plain backdrop nothing does. A person can check that rule by eye, and it needs no AI model. Close-ups fail it too.
- **An empty room counts, but a plain backdrop goes first.** Albany Park and Maiden Home show most of their furniture alone before a wall and a floor, and would have no models otherwise. That rule is the weaker one, because a shelf full of vases on a bare wall passes. So such a photo doesn't count if several products share it.
- **On 29 December 2026 the check chose no room for any of 95 Burrow products.** Its limits were set on 55 of them and on 52 products of the other four stores, and the other 40 were only used to test it. Most of Burrow's Nomad and Range sectionals have no photo that fits, because the catalog keeps a product's first 8 pictures and theirs come later.
- **A job without a photo has no `picture_key`.** It keeps the request, so a photo that is stored later is used without asking again. A product is often asked for when only its first picture is there.
- **A picked model keeps its product out of the queue** while its photo is still in the store. Homes ask for their products every hour, and the reviewer would otherwise judge the same products again whenever the rule for photos changes.
- **Whether a product is a rug is checked wherever a model is made, published or shown** (`MAY_HAVE_MODEL`), and not only in the queue. A later reading of the store can turn a product into a rug, and during an update a worker of the version before may still hand one in.
- **The photo of a rug isn't laid on the floor,** because the catalog can't tell whether it may be. It doesn't know which option a picture shows, and Burrow gives all four sizes of Felix Rug the same one. Nor does it know whether a picture has the whole rug from straight above. Similar proportions prove neither.
- **Jobs are lined up without checking the rights,** which count when a job is handed out and when results come in. So products that people placed are ready to go once a store agrees, and nothing is kept from one that withdraws.
- **Each try keeps its drafts in a folder of its own,** so a worker that lost its job can't overwrite the files of the next one.
- **The worker for 3D models draws each result from the photo's side** (`src/modeller/photo`) and compares the two. That shows where the front is, how to correct the colours, and whether the outline fits. Pixal3D models a product as the camera saw it and TRELLIS.2 facing forward, so each generator says which it does.
- **A square table that stands diagonally is turned before it is fitted to its size** (`src/modeller/stand-square.ts`), or it would come out about a fifth too small, and with sharp corners almost a third. The step before it lines up upright faces, and on a table with blade legs those are the legs, which point at the corners. This one looks only at the top.
- **It turns a model only if four things hold,** and otherwise passes it on untouched: the top fills a square, the model gets at least 15% narrower, it then fits the stated size, and it fits better than before. The top tells tables from chairs, round and octagonal tops and crossed bases. The size tells a crooked table from one that is meant to stand diagonally, so a crooked one whose height came out over 10% wrong may stay crooked.
- **It turns before the photo is compared,** and the expected camera turns along, so the front and the colours are found as for any other model. A review's quarter turns belong to the files of its own draft, which never change, so earlier reviews mean what they did.
- **What stands on a table is taken off before it is fitted to its size** (`src/modeller/table`), or its stated height would be measured to the top of a vase. The tabletop is the highest flat level that covers at least half as much as the widest one, as seen from above. Adding up areas would count a level twice, because the generators make every surface double. Things lower than 1.5% of the longest side go unnoticed, because real tops are up to 0.9% uneven.
- **A thing is taken off only if two things hold,** and otherwise the reviewer gets a warning: the top reaches beyond its foot in every direction, and the table's height then fits the stated size better. The first keeps rims and posts, and the second keeps an upper level that the stated height includes. A part along a whole side, such as a rim, gives no warning.
- **The hole it leaves gets a single colour from the top,** because the vase and the top are usually one surface and nothing shows what was below. That is why a removal is always mentioned.
- **The photo is still compared with the whole model,** since the vase is in the photo too.
- **Only tables and desks are searched** (`isTable`). On a chair or a bed, the largest flat level is the seat or the mattress.
- **ComfyUI remeshes at 384 rather than its usual 768.** At 768 a woven seat becomes thousands of tiny holes, and reducing that to 20,000 triangles tore the whole chair apart.
- **A job is given back when the worker stops or ComfyUI is off,** and only a crash uses up a try. Otherwise three restarts would end a job that nothing is wrong with.
- **A crash is handed in only once the job has another result.** Handing it in earlier would mark that generator as done, and the next try would skip it.
- **A choice is a row whose key is the job** (`src/models/save-review.ts`). Of two admins who choose at once, only one can add it, without a lock. The same choice sent again by the same admin counts as saved, because the first answer may have been lost.
- **Try again makes a new job instead of emptying the old one.** The worker then finds no results under `handedIn`, and the seeds of the earlier rounds are still there to be avoided.
- **A model turned by one or three quarters is stretched to keep its width and depth** (`turnModel` in `src/components/admin/models/draft-model.ts`). The worker fitted it to the true size while it faced sideways, so its sides have to swap. Publishing does the same (`turnShape` in `services/catalog/src/models/shape`), and `src/test/published-like-picked.test.ts` compares the two, or it wouldn't look like what was picked. Both measure the points themselves: the box glTF states is too big for a slanted part.
- **A published shape is written anew from its points** (`src/models/shape`) instead of copied. Drafts are untrusted, so nothing else in the file reaches the public.
- **A person marks the glass, and the marks are bits in the order of the draft's triangles** (`packGlass`, `splitGlass`). Nothing in a generator's file says what is glass, and a draft never changes, so its order can be relied on. Marks of another length are refused.
- **Published glass is a second part of the same file** (`write-shape.ts`), so neither the catalog's answers nor the names of the files had to change, and a page from before draws it solid. A model without glass gets exactly the file it got before.
- **The glass of a product has a material of its own** (`store-glass-material.ts`) with the look of the windows. A `GlassMaterial` would make it a pane, and panes are taken for flat mirrors at night. It casts no shadow, and nobody sees a bulb in a lit globe, so there the glass itself glows.
- **A pick is published by the worker, not by the request that saves it.** The saved pick is the queue, so a crash needs no clean-up, and picks from before there was publishing are published too.
- **Published models have a folder for each store,** although their names come from their content. Taking a store's models back then finds every file, also those of a publish that crashed, and never deletes a file that another store's product uses.
- **Publishing and taking back hold the same lock** (`src/models/store-lock.ts`), one for each store. Otherwise a publish under way could put files back after they were deleted. It isn't the store's row, because reading the store would have to wait for uploads.
- **Taking back is kept apart from `sources.json`** (`models_refused`), which is part of the image. A store that refuses can't wait for a release.
- **One shape serves every option, with a scale for each.** A size that is corrected later then needs no new file.
- **A replaced model's files stay,** because homes and remembered answers may still ask for them.
- **A model that wasn't drawn can't be picked,** or someone could approve what they never saw.
- **The page in Admin draws every picture with one renderer** and copies it to plain canvases. Browsers allow only a few WebGL contexts, and ten views would need ten.
- **The product on the page never changes by itself,** even if the list was loaded again and someone else has chosen. A key pressed just then would count for the wrong product.
- **`rustfs-permissions` runs first,** because RustFS is user 10001, which can't write to a new volume until it owns it.

### Which generators make 3D models, and what they do

**TRELLIS.2 and Pixal3D both make every model, and a person picks.** Each was better at something else in the trial for issue #33, and both have the MIT licence. That trial had 20 products and one photo of each, chosen by hand:

|                              | TRELLIS.2 | Pixal3D  |
| ---------------------------- | --------- | -------- |
| Usable                       | 18 of 20  | 13 of 20 |
| Outline closer to the photo  | 3 of 20   | 17 of 20 |
| Time for one, typical        | 60 s      | 36 s     |
| Time for one, longest        | 180 s     | 105 s    |
| Graphics memory, at the most | 15.6 GB   | 13.7 GB  |

On 28 December 2026 the real worker made models of 36 products from 4 stores, in 76 minutes on an RTX 5070 Ti with 16 GB, with ComfyUI 0.37.0:

|                                           | TRELLIS.2  | Pixal3D    |
| ----------------------------------------- | ---------- | ---------- |
| Handed in                                 | 36 of 36   | 36 of 36   |
| Without a warning                         | 16 of 36   | 9 of 36    |
| Time for one, median                      | 62 s       | 41.5 s     |
| Time for one, longest                     | 180 s      | 156 s      |
| Memory in use on the whole card, at most  | 15,387 MiB | 14,861 MiB |

The memory was read once a second and includes about 1,400 MiB that was in use before.

One person then judged them in Admin, with one choice for each product:

| Choice           | Of the 36 products |
| ---------------- | ------------------ |
| TRELLIS.2 picked | 26                 |
| Pixal3D picked   | 1                  |
| Neither          | 7                  |
| Try again        | 2                  |

- **27 of 36 got a usable model.** The 2 sent back were made again, but none of their new models was usable.
- **The choices don't show that TRELLIS.2 is better.** Admin always shows Pixal3D as A and TRELLIS.2 as B, with their names, so the person could tell them apart from the start. Of two usable models only one can be picked, too. Keep making both until someone has compared them without knowing which is which.
- **Judging took about 10.5 minutes for 50 products,** these 36 and the 14 below, from the first choice to the last. The first product's own time isn't in that.
- **The two trials can't be compared for quality.** The worker takes the store's first photo, and the trial did that for only 3 of its 20 products. All 10 pieces of Burrow furniture in the second run have a room as their first photo, and came out with parts of that room: a desk became the bookcase beside it. Since #384, only a photo of the product alone is used.
- **Two beds came out flat,** because their store lists the height of the base and of the headboard, and the catalog read the first as the height of the bed. The model was then squeezed to it. Since #385 neither counts as the full height, so such a bed isn't published until its store states one. A headboard may start above the floor, so its height would be a guess.
- **The one rug lost its pattern** with both generators. TRELLIS.2's was picked. Rugs get no models since issue #386.
- **7 of the trial's 20 products couldn't be made,** because the catalog has no complete size for them and publishes nothing without one.
- **None of these was a lamp or a glass table.** The trial of issue #382 below is about those.

Later that day the worker made 14 more, in 32 minutes, so that a home can be furnished with 30 published ones:

|                                          | TRELLIS.2  | Pixal3D    |
| ---------------------------------------- | ---------- | ---------- |
| Handed in                                | 14 of 14   | 14 of 14   |
| Without a warning                        | 9 of 14    | 7 of 14    |
| Time for one, median                     | 78 s       | 40 s       |
| Time for one, longest                    | 151 s      | 135 s      |
| Memory in use on the whole card, at most | 14,919 MiB | 14,568 MiB |

- **13 of these 14 were picked, and 1 was sent back.** Its new models weren't usable either. TRELLIS.2 was picked 12 times and Pixal3D once. Don't add them to the usable share of the first 36: they were chosen because their first photo shows only the product and their stated size fits it.
- **A square table can come out turned by an eighth.** This happened to Danu Square Dining Table, whose photo was taken towards a corner. When it was made again three times on 29 December 2026, only Pixal3D's raw models were crooked. Those of TRELLIS.2 were straight, until the step that lines up upright faces turned them by 45°. The page in Admin only turns by quarters. Since issue #387, the worker straightens such tables itself, and all six came out within 0.7° at their stated size.

### 3D models of lamps and glass tables

None of the catalog's five stores sells a lamp or a glass table, so issue #382 tried ten from Sunpan. That store was used for this trial only and isn't in `sources.json`. The real worker made the models on 29 December 2026 in 13.5 minutes, on the same computer as above and with the code before #415 and #419:

|                                          | TRELLIS.2  | Pixal3D    |
| ---------------------------------------- | ---------- | ---------- |
| Handed in                                | 10 of 10   | 10 of 10   |
| Without a warning                        | 2 of 10    | 2 of 10    |
| Time for one, median                     | 43.5 s     | 38 s       |
| Time for one, longest                    | 71 s       | 65 s       |
| Memory in use on the whole card, at most | 13,114 MiB | 13,807 MiB |

The memory was read once a second and includes about 980 MiB that was in use before. The sizes were typed in by hand from the store's pages, because the catalog read none of them: Sunpan writes "35.50D x 16.25H in 90.17D x 41.28H cm".

**No person has judged these models yet.** The agent that ran the trial looked at them all in Admin. It also placed all but Dira in a home on High, took photos of all of those but Whisper, and put Faven, Misty, Aemond and Juliane in front of a mirror. This is what it saw:

| Product              | Better      | Why                                                                       |
| -------------------- | ----------- | ------------------------------------------------------------------------- |
| Faven Floor Lamp     | TRELLIS.2   | Pixal3D added a third shade and squashed the base.                        |
| Vern Floor Lamp      | TRELLIS.2   | Pixal3D's is flattened and skewed.                                        |
| Misty Floor Lamp     | About equal | Both have the right shape, with white balls for its clear globes.         |
| Dira Table Lamp      | None usable | Both are crumpled scraps. Its photo has a coloured backdrop and a plinth. |
| Aemond Dining Table  | TRELLIS.2   | Pixal3D's top is yellow and orange, and skewed.                           |
| Flato Coffee Table   | Pixal3D     | TRELLIS.2's top looks like marble.                                        |
| Xavier Coffee Table  | TRELLIS.2   | It is slightly cleaner. Both stand turned by an eighth.                   |
| Flato End Table      | About equal | Both have a white top and whole legs.                                     |
| Juliane Coffee Table | About equal | TRELLIS.2's top is white and Pixal3D's is mint.                           |
| Whisper Coffee Table | About equal | Both tops are black and slightly skewed.                                  |

- **Glass always comes out solid,** on all six tables and on Misty's globes. Clear glass turns white, milky or marbled. Only Whisper's dark tinted top comes close to its photo.
- **It looks the same in a home, in a photo and in a mirror:** nothing shows through the glass, and nothing is reflected in it. The mirror showed this clearly, but a shiny floor reflects too faintly to tell.
- **Keeping the texture's transparency wouldn't help.** `texture.ts` removes it, but none of the 20 files from ComfyUI had any. Something else has to say which part is glass.
- **Thin parts stay whole.** No stem, arm, leg or frame was broken, neither in a home nor in a photo or a mirror. No product photo showed a cord, so cords are still untested.
- **Things on a table become part of it.** All six tables have a vase or bowl in their photo, and the stated height is then measured to its top. The tables' own tops came out 3 to 15 cm too low.
- **Those things also stopped #419 from straightening a table.** It looked for the top in the highest 15% of the model, where Xavier has only its vases. With the code of #419, both of its raw models stayed diagonal.
- **Since issue #425 the worker takes such things off or warns about them.** These six tables weren't made again. It was tried on the raw models of a dining, a bistro, a side and a round coffee table and a desk, with a made-up vase added to them. Without the vase, their shapes stayed the same as before.
- **Only a person keeps bad models out.** All 20 passed the checks for publishing, also Dira's. The check of #415 now refuses Dira's photo and accepts the other nine.
- **Many lamps with a model gave no light.** The light came from the shade of the usual lamp, which was only used if it needed stretching by 2.2 times or less. Faven needed 3.6, Vern 4.2 and Dira 3.8. Misty was lit, but only at the top three of its six globes. Since issue #424, light comes from the model's own shades. That was tried with lamps we shaped ourselves, not with these four.
- **Vern goes through the ceiling.** Its height can be set from 185 to 259 cm, its stated size is the tallest, and walls are 250 cm high. Since issue #426, the app refuses it under a ceiling at that size. At 185 cm it fits.
- **The usual shapes aren't better.** Without a model, a round glass table is a rectangular wooden one, and Faven and Vern were beige blocks (stretched lamps since issue #424). So the agent recommends making the glass see-through, not going back to those shapes.

**Since issue #423 a reviewer can mark clear glass,** and the app sees through it. The Sunpan models weren't at hand for that, so it was tried on a table and a lamp with three globes that we shaped ourselves. They went through Admin's page, the catalog's publishing code, and the app's materials, wall mirror and photos, in a bare test room. The glass was see-through in all three, and the frame and legs stayed solid. **No person has judged a real glass table or lamp yet.**

In that room, 30 such tables took 0.62 to 0.63 ms a frame with glass and 0.51 to 0.52 ms without, on the computer described below. Each number is the median of 5 runs of 300 frames at 1200 by 800, and both were measured twice. A furnished home hasn't been measured with glass.

### What 3D models cost in a furnished home

`scripts/measure-home` measured this on 28 December 2026 with the code of #383. The home is one room of 60 by 36 feet with 30 different products, and all 30 have a published model. The same build ran twice, the second time with `--block '*/api/furniture/models/*'`, so that every product kept its usual shape.

It ran in Chrome 159 without a window, 1920 by 1080 at a pixel ratio of 1, on Windows 10 with an RTX 5070 Ti, a Ryzen 9 9950X3D and 64 GB of memory. The frame rate had no limit, so it says how much work a frame is and not what someone sees. Each number is the median of 5 runs of 14 seconds, with the lowest and highest:

| Viewpoint           | Quality | Frames a second with models | Frames a second without |
| ------------------- | ------- | --------------------------- | ----------------------- |
| Standing, turning   | Low     | 1,418 (1,399 to 1,454)      | 1,510 (1,492 to 1,524)  |
| Standing, turning   | High    | 787 (765 to 801)            | 788 (749 to 811)        |
| From above, turning | Low     | 2,072 (1,978 to 2,077)      | 2,449 (2,421 to 2,472)  |
| From above, turning | High    | 821 (818 to 837)            | 888 (883 to 926)        |

- **The models cost up to about 15% of the frame rate,** from above on **Low**. Standing on **High**, the difference is smaller than that between two runs.
- **The slowest frames didn't get slower on High.** 1 in 100 took at least 6.4 ms standing and 2.0 ms from above, against 7.2 and 2.0 ms without models. On **Low** that rose by 0.1 ms, to 1.0 and 0.7 ms.
- **The page downloads 18.1 MB instead of 1.3 MB.** Of that, 16.8 MB are the 60 files of the 30 models.
- **All models were on screen after 2.3 to 2.8 seconds,** in 3 tries at each quality from above. App, storage and browser were on the same computer, so over the internet it takes longer.
- **Nothing here says how a weak computer copes.** Only this one was measured.

### What kitchen cabinets cost in a home

`scripts/measure-home --cabinets` measured this on 28 December 2026 with the code of #396, in the same room, browser and computer as the 3D models above. Forty cabinets stood in it: two rows along a wall with wall cabinets above, two islands, and one tall cabinet by itself. Each number is the median of 5 runs of 10 seconds, with the lowest and highest:

| Viewpoint           | Quality | Frames a second with 40 cabinets | Frames a second without |
| ------------------- | ------- | -------------------------------- | ----------------------- |
| Standing, turning   | Low     | 1,514 (1,474 to 1,534)           | 1,528 (1,462 to 1,535)  |
| Standing, turning   | High    | 803 (756 to 829)                 | 793 (762 to 816)        |
| From above, turning | Low     | 2,568 (2,558 to 2,582)           | 2,564 (2,550 to 2,652)  |
| From above, turning | High    | 919 (916 to 930)                 | 922 (895 to 934)        |

- **Forty cabinets don't change the frame rate measurably.** Every difference is smaller than that between two runs.
- **A visit downloads the same 1.3 MB and no 3D models,** because cabinets are built in code.
- **The light in the rooms is there 0.39 seconds after a cabinet is moved** (0.39 to 0.40), against 0.29 (0.28 to 0.29) with only that one cabinet in the room. That's from pressing Enter on a walk to the finished light, on **High**, and before it fades in. The first light of a visit took 1.35 seconds (1.31 to 1.64), against 1.31 (0.52 to 1.33).
- **Nothing here says how a weak computer copes.** Only this one was measured.

### What areas of flooring cost in a home

Measured on 29 December 2026 in a production build, on the sample home with 20 areas on its ground floor, against the same home without any. The areas have five finishes, overlap, cross rooms, and every third one is an L. Browser, computer and window were those of the 3D models above. Each number is the median of 5 visits, which took turns, with the lowest and highest. The frames were counted for 8 seconds while the view turned:

| Viewpoint           | Quality | Frames a second with 20 areas | Frames a second without | First picture with 20 areas | First picture without     |
| ------------------- | ------- | ----------------------------- | ----------------------- | --------------------------- | ------------------------- |
| Standing, turning   | Low     | 1,094 (1,076 to 1,121)        | 1,145 (728 to 1,162)    | 1.16 s (1.09 to 1.28)       | 1.10 s (1.03 to 1.20)     |
| Standing, turning   | High    | 672 (556 to 697)              | 709 (699 to 729)        | 1.33 s (1.23 to 2.90)       | 1.21 s (1.20 to 1.81)     |
| From above, turning | Low     | 1,187 (983 to 1,201)          | 1,277 (856 to 1,374)    | 1.01 s (0.97 to 1.06)       | 0.96 s (0.94 to 1.03)     |
| From above, turning | High    | 661 (647 to 686)              | 704 (669 to 726)        | 1.37 s (1.15 to 1.40)       | 1.05 s (1.00 to 1.17)     |

- **Twenty areas cost 4 to 7% of the frame rate.** The slowest frame in 100 took at most 0.2 ms longer.
- **The first picture comes 0.05 to 0.3 seconds later,** most of all from above on **High**. That's the first frame that is drawn after the page is opened.
- **Dragging stays smooth.** While an area was reshaped on **High**, the median frame took 1.9 ms with one area and 2.3 ms with 20. The slowest frame took 37 and 27 ms, and nothing held the page up for 50 ms.
- **Nothing here says how a weak computer copes.** Only this one was measured.

## Building and releasing

- **`scripts/collect-licences.ts` lists more packages than are shipped,** because nothing in the build's output says reliably what ended up in it. A notice too many does no harm.
- **`NEXT_OUTPUT=standalone` is only set in the Dockerfile,** because `npm start` doesn't work with that output.
- **One image has every command:** `server.js`, `scripts/worker.ts`, `scripts/migrate.ts` and those for backups. So the web app, the worker, the database and the backups always fit together.
- **The image has whole packages for the worker** (`scripts/copy-worker-packages.ts`), because Next.js only copies the files that the web app needs.
- **`npm run dev` doesn't use Node's watch mode for the worker** (`scripts/dev/workers.ts`). That crashes when Ctrl+C reaches it twice, once from the terminal and once from us.
- **An update replaces the web app first and the worker after it** (`docs/self-hosting.md`). A plain `docker compose up` stops every old container before it starts a new one, and the app would be away for as long as the old worker still reads, up to 16 minutes.
- **So the old worker goes on after the migration.** A migration must not break what the version before writes to `reading_tasks`, `questions`, `answers`, `claude_calls` and `pictures`. Such a change takes two releases.
- **The worker gets 16 minutes to stop,** because a call may take 10, and saving its answer another 5 if the database is away.
- **`docker-compose.yml` lists every setting by name** instead of handing over the whole `.env`. Otherwise the web app would get the key for Claude too. A new setting has to be added there.
- **`BUNDLED_POSTGRES` and `BUNDLED_RUSTFS` set how many copies run.** Compose doesn't wait for a service with none, so the same file works with a database or storage from elsewhere.
- **Postgres and RustFS are in a network without a way out,** and publish no port. Nothing on the server can reach them by accident, and they reach nothing.
- **The image has no shell.** To look inside, start its Node: `docker run --rm -it --entrypoint /nodejs/bin/node floorfable`.
- **Fewer memory arenas** (`MALLOC_ARENA_MAX`) keep a hundred pictures at 900 MB instead of 1,020, because glibc gives each thread its own and rarely returns what it held.
- **The image is published by the workflow that makes the release,** because a tag made with the default token doesn't start another one. GitHub holds back the checks of the release pull request for a similar reason, so someone has to approve them.
- **Publishing waits up to twenty minutes for the registry.** GHCR can answer "not found" on and off for minutes after it accepted a push, so joining the two architectures tries again until both can be read.
- **Each architecture is built on its own kind of machine,** because emulating ARM is many times slower, and the licences of sharp are listed for the system that builds.
- **`.release-please-manifest.json` keeps its line breaks.** release-please copies the layout it finds, and the format check refuses the file on one line.
- **Dependabot waits a week with ordinary updates,** so a stolen package has time to be noticed.
