# Design notes

Code comments aren't allowed in this repo. These are the reasons that names and types can't carry.

## Reading a plan

- **Pictures are resized before they are sent** (`src/server/image.ts`). Claude shrinks anything over 2576 pixels or 4784 tiles, which would shift every position it reports. Each 28 by 28 tile costs one token, so blank borders are cut off too. See [vision coordinates](https://platform.claude.com/docs/en/build-with-claude/vision-coordinates).
- **Our code never holds a picture unpacked as a whole** (`src/server/image.ts`). 48 megapixels take 140 MB unpacked, and that several times over while it is worked on. The file is read again for each step instead: first for the blank borders, then to cut out and shrink what is left. sharp does the second row by row, in about 25 MB. Progressive JPG, interlaced PNG, WebP and GIF are still unpacked whole by their decoders, one step at a time.
- **The order of the calls decides that** (`shrinkWhileUnpacking`). `extract` after `autoOrient` makes sharp turn the full picture first, in memory, although the result looks the same. So the borders are cut and the picture shrunk as it is stored, and only the small one is turned. `src/server/turned.ts` works out where that part is once the page is upright.
- **JPG and WebP aren't shrunk by their decoders,** though they could be. The search for borders reads everything anyway, so it wouldn't lower the peak, and it blurs differently. Without it, pictures come out as they did when they were unpacked whole: to the byte if they are upright with 8 bits, and otherwise a few shades off at most. So positions and saved readings stay valid.
- **Blank borders are searched at full size, one color at a time** (`src/server/find-content.ts`). A shrunken copy would be smaller, but it loses what plans are made of: a light grey outline two dots wide is gone at a quarter of the size. Red, green or blue alone needs a third of the memory of the whole and misses nothing, as an outline may show in one of them only. Most photos fill the page, which red alone shows, and then the others are skipped. The memory is given back at once, because waiting for the garbage collector left several copies around.
- **The search is our own** (`src/server/content-edges.ts`), because sharp's `trim` smooths the whole picture first, which took most of the time. Ours smooths only near dots that differ from the background, looking inwards from the edges. It has to agree with `trim` to the pixel, or saved readings wouldn't be recognised. Pictures under 3 pixels across are refused, as `trim` did. The background is the dot at the top left once the page is upright.
- **That search may only take so many looks** (`MAX_LOOKS`), because it holds up everyone else's requests. A small file full of single dots could make it look at every pixel for seconds. Once the looks are spent, `trim` does the work instead, away from the main thread.
- **Each worker prepares one picture at a time** (`src/server/picture-line.ts`). Several at once would add up their memory.
- **A person has one picture at a time in preparation,** whatever they send (`src/server/worker/take-task.ts`). So others get their turn between the floors of a home. Without it, 60 pictures of one person made someone else wait 20 seconds.
- **Four files are loaded ahead of the line,** and not inside it. One that hangs then takes one place of four and holds up nobody, and at most 80 MB wait in memory. If the files of four people hang at the same moment, a fifth waits up to 10 seconds.
- **Loading or storing a picture may take 10 seconds in all,** however slowly it moves. Whoever cancels frees the place within a second.
- **sharp's cache is off** (`src/server/open-picture.ts`). It remembers the last 100 steps, and with them the unpacked pictures they worked on. Its limit of 50 MB doesn't count what the decoders for JPG, GIF and others hold. Every progressive photo stayed in memory with 280 MB.
- **Fewer memory arenas** (`MALLOC_ARENA_MAX` in the `Dockerfile`). glibc gives each thread its own and rarely returns what it held. With two, a hundred pictures of all formats peak at 900 MB instead of 1,020, and the slowest take half as long.
- **A picture may have 50 megapixels, rounded.** That covers phones that call themselves 48 or 50 megapixels, some of which take 50.3. The size is read from the start of the file, before anything is unpacked.
- **sharp may only open JPG, PNG, WebP and GIF** (`src/server/open-picture.ts`). It works through a file before it can say what format it is, and a tiny SVG kept it busy for seconds. A few at once took every thread the server has for slow work, and then nobody got an answer. So the other formats are blocked, for the whole process, and every picture from outside is opened in that one place.
- **sharp is set up only once per process,** remembered on `globalThis`. Everything is blocked first and four formats are then let through, so a copy of the module that did it again would refuse a good picture that was being opened at that moment.
- **An Ultra HDR photo is opened as the JPG it also is.** Its extra brightness was never used, and the dots are the same.
- **PDF pages and pictures are drawn on the processor** (`willReadFrequently` and `isOffscreenCanvasSupported: false` in `src/components/studio/document.ts`). The graphics card can give slightly different bytes each time, and then an answer that was already paid for isn't recognised.
- **Each step of a PDF page is finished before the next one** (`finishEachStep` in `src/components/studio/document.ts`). Chromium draws several steps together, and a line's edges can come out slightly different depending on which steps it draws at once. That follows the timing of frames, so the same page had different bytes each time it was opened, and Claude was asked and paid again. Reading back one dot makes the browser finish what it has. Steps that only choose a color or move the pen don't need it.
- **PDFs are recognised by searching the first 1024 bytes,** because some have stray bytes before the marker.
- **Positions of a floor are pixels of the prepared picture,** the one that Claude saw and that is kept. Nothing has to be shifted, and a plan that is read again starts from the very same bytes, so it's recognised. Only a search still refers to the whole page (`offset` and `full` in `src/server/image.ts`), because the browser cuts the floors out of the original.
- **A picture of a single floor is read as it was uploaded,** not from a redrawn copy. It's also read whole if no floor is found on it, or if Claude can't make anything of the page (`isAboutThePicture` in `src/components/studio/readings/reading-error.ts`). After any other problem the studio stops. Otherwise a busy Claude would lead straight to the next paid request.
- **Saved answers are keyed by the settings, instructions, schema and picture,** so changing any of them asks Claude again.
- **Only good answers are used again** (`src/server/worker/judge.ts`): a plan that can be built and didn't look wrong, or a list with a floor in it. A refusal can be a mistake, and if it were used again, the same picture could never be read. The rule is checked again when a saved answer is used, so bad ones from before it existed don't count.
- **Of several good answers, the one asked for last counts.** It comes from the more careful model, and someone asked for it because something was wrong. A failed or useless **Read this plan again** changes nothing. A plan is good if nearly all its doors and windows sit in a wall, and doubtful otherwise. Of two looks at the same plan, the better one is shown, and the second if they're equal.
- **Uploads from other websites are refused** (`src/server/requests.ts`), because every answer costs money.

## Talking to Claude

- **Only the schema goes to the SDK, not the parser** (`src/server/claude.ts`). With the parser, the SDK throws on cut-off JSON before we can see why Claude stopped.
- **Haiku has no fallback model** to hand a declined request to, so it is sent without one.
- **The instructions are cached.** Requests within five minutes of each other share them at a discount.
- **A spent budget is partly recognized by its words** (`isOutOfMoney` in `src/server/claude-error.ts`). The cap of the usage tier has a code and a payment problem has a type, but a limit set in the Console, for the organization or a workspace, and an empty credit balance look like any other invalid request. Only their message tells them apart, so we look for a few words in it, not for a whole sentence. A `retry-after` header means it passes by itself, so that is never a spent budget. See [spend limits](https://platform.claude.com/docs/en/api/rate-limits#spend-limits).
- **When readings come back isn't shown.** The API names a date, but the limit can be raised sooner, and an empty balance has no date.
- **What people read is kept apart from what went wrong.** A problem has a short name (`src/lib/readings.ts`), which is saved with the reading. The studio has the words for it (`reading-error.ts`), and the worker prints what to do about it (`src/server/claude-error.ts`). The API's own words only go to the log.
- **A failed request answers 500 or 503, never 502 or 504.** Cloudflare may put a page of its own in place of those two, and our words would be lost.
- **Prices** in `src/server/claude-cost.ts` are dollars per million tokens, from the [pricing page](https://platform.claude.com/docs/en/about-claude/pricing).

## The queue for readings

`src/server/readings` is what the web app does with a reading: start it, say how it stands, hand out its answer, cancel it. `src/server/worker` does the work: it prepares pictures and asks Claude. The queue is in Postgres. `src/components/studio/readings` starts readings in the browser and follows them.

| Word | Meaning |
| --- | --- |
| Reading | What a person asked for: a search for the floors in a file, or a home of up to 8 floors |
| Task | The part that is worked on as one: a whole search, or one floor |
| Question | What Claude is asked and paid for, with its second look. Several tasks can wait for one |
| Claim, lease | Who is working on a task or a question, and until when that counts |

- **A lease says that somebody is working, whatever the state says.** It lasts a minute and is renewed every 15 seconds. A cancelled question keeps its lease until its call has ended, and places for Claude are counted by leases, so the limit also holds while calls are being ended.
- **Every later change names the claim and needs a lease that still runs** (`isHeld` in `src/server/worker/claims.ts`). A worker that was cut off finds that nothing is its own any more. Only an answer that was paid for is still saved, with its price, and is used the next time that picture is read.
- **Time is `clock_timestamp()`, never `now()`.** `now()` is when the transaction began. After waiting for a lock it would still see a lease that has run out.
- **Whatever decides something about a person's readings holds that person's row first** (`changeOwnReadings`, `changeReadingsOf`). So a task can't join a question that is just ending, and a block comes either before a call or after it. What doesn't hold that row, such as taking work or renewing a lease, changes one row and waits for nothing after it. So neither can end up in a deadlock.
- **Such changes also wait in line within a worker,** one line for each person. Eight floors waiting for the same row would otherwise use nearly every connection of the worker, and hold up everyone else.
- **Work is taken one at a time, behind a lock of its own** (`holdTaking`). Two workers could otherwise both count 19 calls under way and both begin the last one.
- **Whoever looks writes down what was interrupted** (`noteInterrupted`): a worker every second, the page that asks how a reading stands, and every change to that person's readings before it does anything else. Everything after that can trust the states. If the person's row is held at that moment, it's left for the next look.
- **A question only notes a first answer that a home can be built from** (`first_answer_id`). Then the database alone can decide what an interrupted second look leaves behind, even if no worker is there.
- **A question belongs to its first home.** A person's homes are read one after another, and the same picture can be in two of them. The unique index allows one open question for each picture and person. **Read this plan again** isn't part of it.
- **The id of a reading only counts together with its person.** The browser picks it. Somebody else's id would otherwise have to be refused, which tells that it exists.
- **Cancel works for an id that isn't there yet.** It can overtake the request it's meant for. That request then finds that the reading has ended.
- **A fourth unfinished search ends the oldest one that still waits,** and a fourth home is refused. Nobody can see or cancel a search after a reload, so refusing it would leave people without a way out while no worker runs. With up to three tabs nothing is lost.
- **Nothing asks Claude twice.** The SDK's own repeats are off (`src/server/claude.ts`), and so is its log, which would print what it can't read.
- **A connection that breaks in the middle of an answer counts as unreachable,** not as a bad answer. After a bad answer the studio reads the whole picture instead, which would be the next paid request.
- **Room for pictures is given out in the worker** (`src/server/worker/room.ts`), because the size of a page is only known once it's prepared. Whoever takes a question has room for one picture of 4 MB, and gives back what it doesn't need. A search with more pages asks for more page by page. Only one search at a time may do that, and nothing new is taken while it waits, so two can't wait for each other and none waits for good.
- **After the storage failed, a worker takes nothing until it answers again** (`src/server/worker/storage-trouble.ts`). Everything it does needs a picture, so an outage of a minute would otherwise turn the whole queue into failures.
- **The log never quotes** (`src/server/worker/report-problem.ts`). The message of a failed `JSON.parse` contains a piece of the text, which can be the name of a room.
- **The studio never gives up on a reading that has started** (`follow-reading.ts`). It's paid for, and goes on without the tab. If nothing answers, or the person was signed out, it says so and keeps asking. Only **Cancel** ends it, on the server too.
- **A start without a reply is sent again with the same id,** so it can't start twice.
- **Nothing is asked while the tab is hidden.** When it's seen again, it asks at once.
- **If one floor fails, the studio waits for the others** before it says so. They're paid for, and stay in the list.
- **The web app doesn't hold the key for Claude, the instructions or sharp.** What it imports from `src/server/readings` must not lead to `src/server/worker`.
- **A worker needs `ADMIN_EMAILS` too,** because super admins may still read plans while sign-in is off.

## Reading requests

- **A body is counted while it arrives** (`src/server/capped-body.ts`), because `content-length` may be missing. That header is only believed when it already says too much. Next.js hands a route its body unread and sets no limit. Its own limits are for Server Actions, which this app doesn't use, and for requests that go through the Proxy. Of those it would keep up to 10 MB in memory and cut off the rest without an error, so `src/proxy.ts` never sees `/api` or a large body.
- **A refusal is sent at once, and part of the rest is then thrown away before the connection closes.** Someone who is still sending may otherwise lose the answer: closing at once cost a client written in Go, as `cloudflared` is, 4 to 9 answers in 100. Browsers often read the answer only after they have sent everything. Only stopping to read would leave the connection hanging for five minutes. It ends after 100 MB, which is also the most that Cloudflare's smaller plans let through, or after 30 seconds.
- **An upload has to say its length,** and exactly that much is passed on (`src/server/pass-on.ts`). Knowing it, the storage gets one ordinary request, and one that breaks off leaves nothing behind. Left to itself, the S3 client sends streams in signed chunks without a length, so it's told not to (`requestChecksumCalculation`).
- **Whoever hangs up has to end the request to the storage too.** The S3 client doesn't notice that the stream it sends from has failed, and would wait for the rest for good. A sender who is silent for 30 seconds counts as gone, and a storage that takes nothing for 20 seconds counts as away. Each is only timed while we wait for it, so the message blames the right one.
- **The storage is asked before the body is sent** (`expectContinueHeader`). If it's full or refuses, it says so first. Each upload also gets a connection of its own that way, so slow senders can't use up those of the others.
- **Signing in gets 8 KB.** The most that the lengths in `src/server/auth-bodies.ts` allow is about 6 KB, in an alphabet that takes three bytes a letter. Apple's way back, with a token and a name, is about 1.6 KB, or 4.3 KB for a very long name in such an alphabet. Raise this limit with those lengths.

## Accounts

- **`auth()` is made on first use,** because `next build` loads the routes, and importing one shouldn't open a database or need the production settings.
- **Each page checks who is signed in, not the layout around it.** Next.js can keep a layout while the page inside it changes, so a check there can be skipped. The API checks for itself too.
- **Better Auth and Fables share one database,** so deleting a user removes their Fables with them.
- **The check on where a request comes from is switched on by name** (`disableOriginCheck: false`). Better Auth quietly turns it off in tests, which would then prove nothing.
- **`/api/auth` doesn't use `refuseOtherSites`.** Google, Apple and the others send people back there from their own sites, and Better Auth makes its own checks.
- **Accounts are joined only when both sides have confirmed the email.** Otherwise someone could sign up with your address, wait for you to arrive through Google, and keep their password for your account. That is why no provider is listed as trusted.
- **Each way to sign in is saved only once,** which the database checks. Two sign-ins with GitHub at the same moment could link the same account twice, and Better Auth then refuses it for good. Now the slower one is asked to try again.
- **Sessions last 30 days and aren't extended.** Pages can read the session but can't set cookies, so the cookie and the database would drift apart.
- **A password try is counted before the password is checked,** and forgotten if it was right. Counting afterwards let a burst of guesses through, because they were all checked before the first was counted. Only a new session, or the note that the email is unconfirmed, proves it was right. Any other answer, such as one to a damaged request, proves nothing.
- **Requests from other websites are refused before a try is counted** (`formCsrfMiddleware` in `src/server/auth-guards.ts`). Better Auth only does this after our check, so any page could have locked someone out through its visitors.
- **The lockout counts wrong passwords per email,** next to Better Auth's limit per address, because guesses can come from many addresses. Emails without an account are counted too, so a lockout doesn't reveal who has one. Only a fingerprint of the email is kept, because people mistype other people's.
- **Emails that anyone can ask for are counted per recipient** (`src/server/limited-email.ts`), at most five an hour, next to Better Auth's limit per visitor. They're counted as they go out, in the background, so the answer doesn't show it, and an address without an account leaves nothing in the database. Signing up takes at least half a second for the same reason as Forgot password (`TELLS_NOTHING` in the route): sending an email, saving an account and doing neither were a few milliseconds apart. A sign-up also takes at least 0.3 seconds from when its password was hashed (`hideTheRest` in `src/server/same-time.ts`), because the wait in line can use up the half second. Invites aren't counted, because only admins send them. "Your password was changed" isn't either: it's a warning, and it takes a link from the mailbox.
- **The last two of the five are kept for links to choose a password.** Such a link works in any browser, and for as long as the count lasts (`PASSWORD_LINK_SECONDS`). So while nothing more is sent, the mailbox holds a link that lets its owner in, no matter who asked for it. Three rules keep it that way. The form can't choose where the link leads (`resetPage` in `src/server/auth-bodies.ts`), or a stranger could use up the limit with links to the wrong page. An email that couldn't be sent isn't counted. Choosing a password ends the other links, so it starts the count again.
- **Both counts are in `password_tries`** (`src/server/lockout.ts`), told apart by their `kind`. So a lockout doesn't stop reset emails, and asking for emails locks nobody out. Neither is counted inside a transaction, or a sign-up that fails at that moment would undo it.
- **Sign-up is refused up front when email can't be sent.** Otherwise it would leave an account nobody can confirm.
- **A copy of the database opens no account.** Links for a new password are stored as hashes (`storeIdentifier` in `src/server/auth-options.ts`), so a link can't be told from its row. That's why asking for one link ends all others by the person they belong to. Keys from GitHub, Google and Apple are dropped before they're saved, because nothing uses them after signing in.
- **An address from another service is checked before Better Auth sees it** (`findProblem` in `src/server/unconfirmed-accounts.ts`). Better Auth writes it in small letters, and some unusual letters, such as the sign for kelvin, turn into ordinary ones. It would then belong to someone else.
- **In development the secret is made once and kept in the database** (`developmentSecret` in `src/server/auth-address.ts`), so restarting doesn't sign you out. It lasts as long as the sessions it signs, each checkout has its own, and nothing is left on the disk. In production the database never holds it: the app needs `BETTER_AUTH_SECRET` there, or a copy of the database could let someone in.
- **The test account needs `NODE_ENV` to be `development`** (`src/server/test-account.ts`), not just anything but production, so a missing setting leaves it out. Everywhere else, starting the app removes its password and sessions, in case the database came from someone's computer. Its Fables stay. Its email ends in `.test`, which nobody can own.
- **Apple's secret is signed each time it's used** (`src/server/apple-keys.ts`). It's a token that runs out, and Better Auth reads it only when it asks Apple something, so a getter always gives it a fresh one.
- **The first start waits for Pocket ID.** If it's down, the app starts without it and tries again when someone uses it. If it answers nothing at all, the first sign-in page takes as long as the connection does to give up.
- **An email is tried again only if the service surely didn't take it** (`src/server/email-error.ts`): it answered with a 4xx code, or the connection never came about. A connection that breaks or falls silent later proves nothing, because the email may be on its way. Nor does the limit of 15 seconds. Waiting for the greeting ends before the limit for silence would, or the two couldn't be told apart.
- **Waiting tries are kept in memory, at most 50 of each kind** (`src/server/patient-email.ts`), so nobody can pile them up without end. Above that, an email gets one try. Each kind counts for itself, so a crowd of sign-ups can't take the tries of the emails to people who have an account. An email counts once for its address, however often it's tried, and isn't counted any more once the last try has failed. If the app stops, waiting tries are lost, and their emails stay counted for up to an hour.
- **Emails are sent without making the reply wait** (`src/server/background.ts`). Otherwise a slow or failed one would reveal that an email has an account.
- **`VISITOR_ADDRESS_HEADER` switches `TRUSTED_PROXIES` off** (`src/server/visitor-address.ts`). Better Auth would skip trusted addresses in that header too. Someone who trusts Cloudflare's ranges would then put visitors who really come from them, as with iCloud Private Relay, on one shared limit. The header holds one address, so there are no proxies in it to skip.
- **In production, a damaged or half-filled setting stops the app from starting** (`src/server/check-settings.ts`). Carrying on without it would hide the mistake until someone can't sign in, while the health check says that all is well. The message names the settings but never repeats a value, because a password may have been pasted into the wrong one.
- **An email that wasn't sent is reported in our own words** (`src/server/email-error.ts`), without the library's error as its cause. That error holds what the email service answered, which may repeat the address or part of the email, and the terminal prints causes too.
- **Certificates are checked even with `NODE_TLS_REJECT_UNAUTHORIZED=0`,** because the connection asks for it itself. For a service with a certificate of your own, add its authority with `NODE_EXTRA_CA_CERTS`.
- **One limit covers a whole email,** next to those for each step, because a service that sends a little now and then never reaches the others.
- **Pocket ID has to send a signed ID token.** `requireIdTokenVerification` makes sure one can be checked, but Better Auth still accepts an answer that has none, so `accountSubject` refuses those.
- **Every account has a confirmed email before anyone gets in** (`src/server/unconfirmed-accounts.ts`). Another service that hasn't confirmed the address is refused, because its user could be a stranger holding your email.
- **Until an email is confirmed, a second sign-up removes the first password.** Nobody knows which of the two owns the mailbox, so the password is chosen through a link sent there. Otherwise the owner would confirm an account whose password a stranger chose. An account without a password can't be confirmed with a plain link, not even an older one. Its owner is sent a link to choose a password.
- **A confirmation link only works in a browser that knows the password** (`src/server/known-browser.ts`), because it signed up there or has just tried to sign in. Anywhere else, the link could be one a stranger asked for, so whoever opens it chooses a password instead. It also means nobody can be signed in to a stranger's account by a link. This is checked in the same transaction that confirms the account, because a second sign-up may have just removed the password. The cookie isn't signed: it only says something about the browser it's in, and a stranger can't put it into someone else's.
- **That cookie belongs to one saved password, not to the email.** It holds a fingerprint of the id that the password's row has in the database. An unconfirmed account can go away, and someone else can sign up again with the same email and a password of their own. The browser that knew the first password would then confirm the stranger's. While an account is unconfirmed, a password is never changed, only removed, so a new one always has a row of its own. After a sign-up, the password is looked up by the id in the answer, never by the email, which may belong to a stranger's account. After a sign-in, the password that is looked up has to be the one that was just checked. An email that's taken gets a random value, so the cookie looks the same for everyone.
- **The id of a new account is made the way Better Auth makes its own** (`generateId`). For an email that's taken, Better Auth answers with an id it made up, and one of another shape would tell them apart.
- **Better Auth only answers the paths the app uses** (`IN_USE` in `src/server/auth-guards.ts`). It offers more, such as changing a password, that would each need the same care. The route asks the same list first, because Better Auth counts requests per path and saves the count before it looks whether there is such a path. Made-up ones filled the database, and a new one each time never reached the limit. The link in a reset email is a path of its own for each token, so it isn't counted at all (`customRules`).
- **Better Auth only gets the fields that the app's own forms send, each with a maximum length** (`src/server/auth-bodies.ts`). It saves the start of a sign-in with another service, whatever else was sent with it, and anyone can start one without an account. Nor does it get anything in the address of those requests: it would refuse a damaged one only after the email was confirmed. The check looks at the request alone, so its answer doesn't show who has an account. Text with half a surrogate pair is refused for the same reason: it can't be saved or put in a link as it is, so an address with an account got another answer than one without. The way back from another service (`/callback/:id`) isn't checked there: the service writes it and may add fields. Only a name from it is kept.
- **Names and pictures from another service are shortened, not refused** (`shortProfile` in `src/server/join-guards.ts`), because nobody could do anything about it there. A long name in the app's own form has to be refused. Better Auth repeats the name as it was sent if the email is taken, so a shortened one would show that the email is free.
- **After signing in, the saved password is looked at once more** (`src/server/replaced-passwords.ts`). Checking takes a moment, and a reset in between only ends the sessions that exist by then. The second look comes after the session is saved, so either it notices the new password or the reset ends the session. That only holds because a reset locks the person first (`startReset`). Better Auth ends the sessions before it saves the new password, all in one transaction. A sign-in in between would save its session unseen and still find the old password. Now it waits, because saving a session needs the person's row too. The second look hashes nothing: every saved password has a salt of its own, so it's the same one only if the saved text is the same (`wasCheckedAgainst`).
- **Resetting a password confirms the email,** because the link was in the mailbox. That happens before Better Auth sets the new password (`confirmThroughPassword` in `src/server/join-guards.ts`), so someone who may not join changes nothing. The old password goes at the same time, because a stranger may have chosen it and Better Auth takes a moment to save the new one. The moment an email is confirmed, either way, other services and sessions the account already had are removed. Accounts made before unconfirmed addresses were refused may hold a stranger's. A reset also uses up every other reset link in the same transaction. So an older email can't undo it, and of two links used at once only one counts.
- **Only the link itself tells whether it's for joining or for a reset** (`answerLinkHolder` in `src/server/password-links.ts`). The page looks it up in the database. Nothing in its address says so, and Forgot password gives the same answer for everyone. Whoever has the link has the mailbox, so the page may also say that the account is blocked.
- **The page after signing up is true for every address.** It names the address and the next step, and never promises a link, because an address with an account gets none.
- **What must succeed or fail together shares one transaction.** Better Auth opens some transactions itself, and using up an invite has to be part of the one that saves the account. So its Kysely instance also remembers its open transaction (`src/server/auth-transactions.ts`), and `currentDatabase()` (`src/server/current-database.ts`) gives everyone that one, or the pool if there is none. Code inside a transaction can't open a second one by mistake: `transact` joins the open one. A second one could wait forever for a lock that the first one holds, and Postgres can't see that.
- **Better Auth has to be told to use transactions** (`transaction: true`), because it leaves them off for a Kysely instance.
- **Work that outlives a request leaves the transaction first** (`runInBackground`), or it would be undone with it, or use one that has ended. That's why it's given a function to start and not a promise. Work that forgets to leave fails once the transaction has ended, because going on without one could save half of something.
- **A change someone was told is saved stays saved,** because each request has a transaction of its own. Nobody else's failure can undo it.
- **Admin changes never mix with each other or with someone joining** (the access lock in `src/server/locks.ts`). Every admin change holds it alone. Every transaction of Better Auth shares it, and so does every one of ours that confirms an account or changes an invite. It's an advisory lock, because Postgres lets newcomers share a locked row while a change waits for it. A steady flow of sign-ups kept the emergency switch out for good that way. Saving a Fable doesn't share it, or a sign-up that hangs would hold up everyone's saves as soon as an admin changes something.
- **Everything about an unconfirmed account holds its address** (the address lock, `holdJoining` in `src/server/locks.ts`): signing up, confirming, choosing a password, coming with another service, and making room for the next account of an invite. After that the account is read again, because someone else may just have confirmed or removed it. Without the lock, two sign-ups at once for a new address got other answers than for a taken one.
- **Whoever uses an invite may remove the account it made before,** which has another address. So both addresses are found first and locked in a fixed order, and then the invites, which must still belong to the account. If an invite has made another account by then, that address is locked too, but only if it's free. Waiting for it out of order could go on forever, so the transaction starts again instead. Starting again every time wasn't enough: of six sign-ups at once with one invite, one kept losing its place.
- **At most two sign-ups at a time hold a connection** (`SIGN_UPS` in `src/server/auth-transactions.ts`). The others wait before they take one, and whether they're allowed is checked once more as the first step of their transaction. Better Auth has connections of its own, with places left for looking up who is signed in, so a flood of sign-ups doesn't keep an admin out.
- **A transaction of Better Auth is given up after 5 seconds** (`LONGEST_TRANSACTION_MS`), and the answer says that Floorfable is busy, whatever the address. An admin's change waits for the sign-up, and the sign-up may wait for others who use the address or the invite. Postgres would end the transaction too, but only after 10 seconds and with an error nobody understands. What was started goes on for a moment, but can't save anything any more.
- **At most three passwords are hashed at once** (`src/server/password-turns.ts`). Hashing one takes a fifth of a second, 64 MB and one of Node's four threads, and those threads also check everyone's session cookie. With 200 passwords in line there, every page took 7 to 11 seconds, and so did the emergency switch. Now one thread is always left for that, and whoever waits takes up no thread, no memory for hashing and no connection.
- **Passwords have two lines.** Two at a time are for what anyone can cause: trying to sign in, and signing up without an invite. The third place is for people who hold a link: to choose a password, or an invite nobody has used. So trying passwords, however often, can't keep an owner from taking their account back, or a guest from joining. Each link has one place there at a time, or one person could fill that line with a single link. With new accounts set to **Open**, a stranger can still fill it with the links of about 110 unconfirmed accounts at once, and keep it full with about 5 new links a second. An owner is then refused as busy too, but their link isn't used up and works afterwards. Nothing tells the owner of an account from a stranger before the password is checked, so signing in waits with the strangers. If they fill the line, it's refused as busy until they stop. Another service, or a session that's already open, still works.
- **The password of a sign-up is hashed before its transaction,** and Better Auth then gets the finished hash (`hashOnce`). It would hash inside, and hold a connection and the access lock while it waits in line. The emergency switch then took 5 seconds. Whether the sign-up is allowed is checked again when its turn to hash comes, so after sign-in is turned off, those in line are refused without hashing anything. The password of a reset is hashed ahead too, for the sake of its line.
- **A try whose password wasn't checked doesn't count as a wrong one** (`takeBackPasswordTry`), because the line was full, the wait too long or hashing failed. It's still counted first and taken back later, or a burst of guesses would get through.
- **What a stranger can cause never stands in front of what only the owner of an account can cause, and nobody's waiting time depends on what an address is.** Check every place where something waits against this. A line per address broke both: whoever knew an address could hold up its owner's reset for as long as they liked, and the time of Forgot password showed whether there was an account.
- **Three more kinds of work wait in line, before they take a connection** (`takeTurn` in `src/server/turns.ts`): sign-ups, the links sent to one account (confirming it or choosing a password), and one person's saves and deletions. Otherwise ten requests that wait for the same lock hold every connection of the app. One person could cause that with 30 large saves, or by opening a confirmation link 300 times, and an admin then waited 9 seconds. Only someone who has a link stands in the line for links, not whoever knows the address or is signed in.
- **A line holds 100, and nobody waits longer than 10 seconds.** After that they're told that Floorfable is busy, and the studio tries a save again by itself. A turn ends after half a minute at the latest, even if its work never does, so nothing can stay locked. Whoever hangs up leaves the lines for passwords, sign-ups and links. A save stays in line, because the work in it would be lost if the tab was just closed.
- **The lines only count within one running app.** The locks are what makes it right, and a few still wait for one with a connection: a reset for the one save under way, and whoever confirms an address for the two sign-ups that may be under way with it. The step after a sign-up for a taken address isn't in a line either, but there can't be more of those than sign-ups.
- **Joining with another service takes its connection first,** because Better Auth opens that transaction itself. It can wait for the address or the invite, but each one needs a fresh code from the service, and nobody holds those locks for more than 5 seconds.
- **The first step of a sign-up or a reset is passed on by the hook before it** (`beginSignUpWith` and `beginResetWith`), with the line it waits in. Better Auth opens the transaction itself and doesn't say what it's for.
- **Everyone takes locks in the same order:** access, addresses, invites, people, sessions, Fables, pictures. If Postgres still ends a transaction because two wait for each other, it runs again, at most three times. That's safe as long as nothing outside the database happens inside one, so never send an email there.
- **Every admin change is a transaction of its own, with its audit entry** (`src/server/admin-change.ts`). Inside, it checks that the session that asked still exists and that the admin still has the right, because a slow request can outlive both. Someone whose session has ended, or who isn't an admin any more, gets the answer of an address that doesn't exist. An admin who asks for something only a super admin may do is told so, because they know the panel.
- **Joining is in the audit log too** (`admit` in `src/server/joining.ts`), with the address the invite was sent to and who sent it. An invite works for any address, and the link between the two is lost in the other tables when the account is deleted. The entry is part of the transaction that lets someone in, and the newcomer stands where the admin does in other entries.
- **The audit log is read from a position, not a page number** (`src/server/audit-log.ts`). A position is the time and number of the last entry shown, so an entry written meanwhile neither repeats nor hides one. The number settles the order of entries with the same time.
- **An action the app doesn't know still shows in the audit log** (`describeEntry` in `src/lib/audit.ts`), by its name. A newer version may have written it before the app was set back to an older one.
- **Whether another service may create an account is decided inside Better Auth's transaction** (`admitNewUser` in `src/server/join-guards.ts`), because the address isn't known earlier. For the same reason the address is locked only there. The invite is used up in the same step, so if the account can't be saved, the invite is unused again. The id of the account is chosen there too, because the invite points to it before Better Auth has saved it.
- **An invite's link is its id and a signature** (`src/server/invite-link.ts`), made with a key that is derived from the app's secret for this purpose only. No other signature of the app can stand in for it, and a copy of the database lets nobody in. A damaged link reads like no invite.
- **Opening an invite only sets a cookie,** because email scanners open links too. Scripts can't read it, it lasts an hour, and the address of the sign-up page doesn't hold the code. In development, Next.js doesn't log these requests, because their address does.
- **The invite cookie works with Apple,** although Apple comes back with a POST from its own site, which leaves such cookies out. Better Auth answers that POST by sending the browser to the same address with a GET, for the sake of its own cookie, and the browser sends both with it.
- **One write decides who gets an invite** (`spendInvite` in `src/server/invites.ts`). It only changes an invite that is unused and in time, and whoever changed nothing isn't let in. Cancelling works the same way: if the invite was used meanwhile, the admin is told, and the audit log has no entry.
- **An invite is saved with one account at a time, but an account can have several.** Signing up with the same link and another address removes the unconfirmed account that link made. Someone else may have signed up with that address since, and then the account stays and only the invite moves on. If an account kept only the last invite, a stranger with an invite of their own could sign up with your address, move on, and leave you with none. When an address is confirmed, the newest of its invites that still works is used up.
- **Asking for a new password offers the opened invite to the unconfirmed account** (`offerToUnconfirmed` in `src/server/joining.ts`). Someone who comes back with GitHub or Apple is sent there if the address has an older sign-up, whose invite may have ended. An offer doesn't take the invite away from the account it signed up. If it did, whoever has an invite could sign up, ask for a password for another address and see from their own link whether that address has an unconfirmed account. Forgot password makes one for a super admin, so it would even show who the admins are. Super admins are offered nothing, because they don't need an invite. If someone else is using the address or the invite at that moment, nothing is offered, and the person has to ask again.
- **Only the Forgot password form offers an invite.** The app also sends such emails by itself, for example when a link is opened in a browser that doesn't know the password. It leaves that browser's cookies out (`sendPasswordLink` in `src/server/unconfirmed-accounts.ts`). Otherwise anyone could take the invite of whoever opens a link to their account.
- **Signing up with an address that's taken lets go of the invite's last sign-up too,** as any other address does. Otherwise that person's own link would show who has an account.
- **An account that was removed meanwhile can't be confirmed.** `confirmAccount` refuses it, because Better Auth goes on to confirm whichever account has the address by then.
- **Send again and Cancel name the invite, not the address** (`src/server/invite-changes.ts`). The list may be old by the time someone clicks, so the invite's state is read inside the transaction. With only an address, sending again just after someone joined would invite them a second time. It's also why two clicks at once send one new invite: the second finds that the invite was replaced.
- **A cancelled invite that is sent again becomes a replaced one.** Its link then says to use the newest email, not to ask for a new invite.
- **An invite is saved before its email is sent,** and the panel then waits for the email. No transaction is open meanwhile, so a slow email service holds nobody up. If the email fails, a second transaction marks the invite and adds its own entry to the audit log. The entry about sending it stays, because the invite exists and its link can be copied.
- **Admin ignores clicks for half a second after its buttons change** (`src/components/admin/double-click.ts`). The second click of a double click would otherwise land on the opposite action, such as **Remove as admin** after **Make admin**.
- **A sign-up that isn't allowed is refused before the address is looked up** (`refuseStrangers` in `src/server/join-guards.ts`). Better Auth answers a taken one differently, and turns a refusal into "Check your email".
- **A super admin's account is made by Forgot password,** without a password and unconfirmed. Anyone can cause this, so it gives nothing away and does no harm: whoever owns the mailbox gets a link, as for any other account. The answer takes at least half a second for every address, because making the account and its link takes longer than finding nobody.
- **Forgot password never waits for a lock** (`transactUnlessBusy` in `src/server/current-database.ts`), so its time can't tell anything about the address. It takes the same locks for every address, before the list of super admins is looked at. If one isn't free within a millisecond, it leaves out its own step: making a super admin's account, or offering an invite. The answer is the same, and an account that exists still gets its link. Only a super admin who has no account yet has to ask again.
- **A service that hasn't confirmed an address is refused before the address is looked up** (`src/server/providers.ts`). Better Auth would answer differently for an address with an account, and strangers can make one for a super admin through Forgot password. Pocket ID needs `mapProfileToUser` for this, because Better Auth ignores `getAccountFields` there. Apple's options are added to, not copied, because a copy would keep its first secret.
- **An address that doesn't exist and `/admin` are the same page** (`src/app/[...elsewhere]/page.tsx`), and so are their API routes (`adminRoute({})`). A page of its own would give itself away, because Next.js puts the name of the route in its answer and tells which methods a route has. The panel's code is loaded late (`LazyDesk`), or every missing page would list it.
- **The page for a missing address asks nothing about the visitor** (`src/app/not-found.tsx`). Its one link goes to `/`, which leads to the studio or to signing in. It opens the start afresh and loads nothing ahead, so the 3D code stays away. Next.js sends this page along with every other page, so keep it small.
- **Its title is in the page, not in `metadata`** (`src/components/PlainPage.tsx`). Next.js draws the missing page in the browser, and takes the metadata of the address that was asked for. That would have to be changed in the file that also answers `/admin`.
- **The page for a crash asks nothing about the visitor either** (`src/app/error.tsx`), so `/admin` and a missing address stay the same when something fails. Both fail in the same place, and then even the code to quote is the same.
- **`global-error.tsx` imports the styles and the font itself,** because it takes the place of the main layout.
- **The code of a crash never contains the error's message** (`crash-code.ts`). A message could name a Fable or a person.
- **The home has a guard of its own** (`home-guard.ts`), so a broken Fable can't lock anyone out: the menu with the others stays. **Try again** goes back to Model and closes the open panel, because one of them may be what fails.
- **Pages and API routes each have their own copy of the server's modules** in a production build, with their own `auth()` and their own two pools of up to 10 connections. So one running app uses 40 at most. The lines are separate too, but only API routes sign people in, sign them up or save a password, so there are still at most three hashes at once. It's also why the warning about an empty `ADMIN_EMAILS` is remembered on `globalThis`.
- **Whether someone may be signed in is asked twice** (`letIn` in `src/server/people.ts`): before a session is saved (`src/server/sign-in-guard.ts`), which covers every way of signing in, and on every request. A sign-in that is under way during a block can still save its session a moment later. The check on every request refuses it, and **Unblock** removes the sessions once more, so that it doesn't come alive again.
- **The database saves whether someone is an admin, never that they're a super admin** (`roleOf` in `src/lib/access-rules.ts`). The role is worked out on every request, `ADMIN_EMAILS` first. So the list on the server is the only way to become a super admin, and what was saved for someone comes back when they leave the list.
- **Turning sign-in off deletes sessions, though every request is checked anyway** (`src/server/emergency.ts`). Admins may sign in again, so a request can't tell their old session from a new one. The setting, the sessions, the number of people and the audit entry are one transaction. The number in the question is only a forecast. The panel asks for it again when someone agrees, and shows the question again if it has changed (`use-turning-off.ts`). Someone can still sign in between that and the change, and the audit log has the number that counts.
- **Turning it on deletes the sessions of everyone it kept out.** A sign-in that was under way when it went off can still save its session a moment later. It doesn't work while sign-in is off, and it may not come alive afterwards.
- **A change to a person ends their sessions if they weren't let in before it or wouldn't stay after it** (`keepsSessions` in `src/lib/access-rules.ts`). That covers a block, an unblock, and a new role or exception during an emergency. An admin who is no longer an exception is signed out like the other admins were, and can sign in again.
- **An invite that doesn't work isn't used up either** (`admit` in `src/server/joining.ts`). A super admin can join while sign-in is off, and may have opened somebody's invite before.
- **"Paused" appears after the right password only, like "blocked",** and doesn't count as a wrong try. For signing up, everyone gets it before the address is looked up.
- **The sign-in page believes the setting, not the address** (`findRefusal` in `src/app/(account)/login/page.tsx`). Someone who reloads `/login?error=PAUSED` later must not read that Floorfable is still paused.
- **The panel asks for the settings again** when you go to another section, come back to the window or the computer wakes up (`use-settings.ts`), because another super admin may have changed them.
- **The panel shows a setting only once the server has confirmed it** (`saved-settings.ts`). It asks for the settings after every change, because changes overlap and an answer can be older than what another window saved. If a change gets no answer and the settings can't be asked for either, it shows none.
- **Better Auth's own answer about the session is checked too** (`sessionWhileLetIn`), because that route answers from the session alone.
- **Who is signed in is asked once more right before each call to Claude** (`askerOf` in `src/server/requests.ts`, checked in `src/server/claude.ts`), because an upload can take minutes, preparing the pictures takes a moment, and one request may ask Claude more than once. Someone who was blocked or signed out meanwhile starts no paid reading. An answer Claude is already working on is finished and saved. A saved reading costs nothing, so it isn't checked again. If a second look at a plan isn't allowed any more, the first answer is used, because it's paid for. It isn't kept for later, because it looked wrong.
- **Saving a Fable asks inside its transaction** (`writeWhileSignedIn` in `src/server/people.ts`), so a save that was under way during a block or a deletion is refused instead of failing. It locks the person and their session first. So a block, a deletion or the emergency switch waits for a save that came before it, and one that comes later finds no session. It asks for the session too, not only for the person. Otherwise the save of an admin who was just signed out by the emergency switch would still go through, because admins may sign in again.
- **When someone was last seen is only written by API routes,** at most once an hour and without making the reply wait.
- **An account counts from when its email is confirmed.** `confirmAccount` sets `createdAt` again, because someone else may have started the account long before.
- **The details of a person are a dialog only where they cover the list** (`DetailsFrame.tsx`). There, Tab would otherwise go to rows behind them. What a change did is said in the dialog too, because the line above the list can't be seen or heard then. Beside the list they stay a part of the page, so an admin can go from person to person.
- **Admin opens in a new tab,** so the home in the studio stays as it is.
- **An open Admin tab empties itself when someone else signs in or the person signs out** (`src/components/account/signed-in-user.ts`). The studio and Admin keep the account's id in the browser's storage, because the browser tells the other tabs when that changes. Asking the server would take until someone comes back to the tab. The page's inline scripts are removed too, because Next.js writes the admin's own address into them.
- **The links from Admin to the studio load the page afresh** (`target="_top"`). Otherwise the Back button would show the settings from when Admin was first opened.
- **Requests for Fables say who they're for** (`OWNER_HEADER`). Someone else may have signed in from another tab, and the browser would send their session with a request from this one.
- **The studio starts afresh for each person** (`src/components/studio/StudioFrame.tsx`). Following a link to the same page brings the new person's details to the plan the last one had open. It sits in the page, not the layout, because Next.js keeps a layout as it was.
- **Signing out loads the sign-in page afresh,** so nothing of the last person is left in the browser's memory for the Back button to show.
- **The room behind the account pages is in their shared layout** (`src/components/account/AccountFrame.tsx`). Next.js keeps it while the page inside changes, so the film plays on and isn't loaded again.
- **Narrow windows always get the tall film,** whatever their height. On some phones the keyboard makes the window shorter, and the film would otherwise change while someone types.
- **The films are kept by browsers for a week** (`next.config.ts`). Files in `public/` are otherwise asked for again on every visit. A new film needs a new file name, or some people see the old one for a week.
- **The button of a form that is being sent isn't `disabled`,** only marked as such. A disabled button loses the focus, and then someone with a keyboard or a screen reader has to find their place again.

- **Search engines may list nothing while people need an invite** (`NOT_IN_SEARCH_ENGINES` in `next.config.ts`). The start leads to signing in, and whoever found it by searching couldn't join. It's a header for every address, because a list of private pages would have to name them and one could be forgotten. There's no `robots.txt` that forbids reading: a search engine that may not read a page doesn't see the header, and some chat apps would show no preview.
- **The preview of a shared link leaves out the page's own address** (`src/app/layout.tsx`). Some apps open the address a preview names instead of the link itself. An invite would lead to the start without its code, and the real address would put the code into the preview.
- **Previews are made for each request, not while building,** because the published image doesn't know `BETTER_AUTH_URL` yet. That's what `connection()` is for.
- **The icons for home screens have no round corners** (`scripts/shared-link/home-screen-icon.svg`). Phones cut their own shape, and Android may take away everything outside a circle of 80%.
- **Added to a home screen, Floorfable opens as a page in the browser** (`display` in `src/app/manifest.json`), so there's still a Back button and signing in with another service works as usual.

## What a page may load

Every page comes with a list of what it may load and run (`src/server/content-policy.ts`). Everything else is off, so a script that someone manages to smuggle into a page doesn't run. This is a second lock: no way to smuggle one in is known.

- **A script has to be one of our files, or carry the nonce of its page.** That's a random value, new for every answer. Next.js writes small scripts into each page with what the page was made from. They're different for each request, so they can't be listed by their hash, and its subresource integrity only covers files. Its `externalBrowserRuntime` would do without them, but it needs React's experimental version.
- **`src/proxy.ts` is only there for the nonce,** because Next.js takes it from the request. It leaves out `/api`, and any request with a body of 10 KB or more, or of unknown size: Next.js reads a whole body before it answers, so strangers could keep requests open and memory in use. A smaller body has to go through, because a sign-in form that is sent before the page is ready arrives that way, and the page that comes back has to work.
- **Requests marked as loading ahead get a nonce too.** The guide of Next.js leaves them out. But a browser that loads a whole page ahead shows that same page later, and without a nonce it would stay dead.
- **No page is made while building** (`connection()` in `RootLayout`), because it would have no nonce and none of its scripts would run. Development makes every page afresh anyway, so nobody would notice there.
- **`next.config.ts` sends the same list without a nonce for everything outside `/api`.** Workers need it: they follow the list that came with their own file, not the one of the page. It's also the safety net, because a page that the Proxy misses then runs no inline scripts instead of all of them. `/api` is left out because headers set there replace a route's own, and saved pictures have a stricter one.
- **Only the PDF reader may use WebAssembly** (`'wasm-unsafe-eval'` for `/pdfjs`). Its worker unpacks some pictures and converts colors with it. Without it, a page could come out in slightly different colors, and Claude would be asked and paid again. This doesn't allow turning text into JavaScript.
- **Browsers get zod without its test for `eval`** (`src/components/zod-without-eval.ts`, put in place by `next.config.ts`). zod tries it once and carries on when it's refused, but the browser reports the try as a break-in.
- **Requests may go to `data:` addresses,** because the furniture models hold their shapes in them and three.js asks for those like for files. Nothing leaves the browser that way.
- **Pictures may come from `blob:` and `data:` addresses:** photos, floor plans and the paint roller at the pointer. Pictures of store products come from the address in `CATALOG_PICTURES_URL`, and from no other site.
- **Style attributes are allowed, style elements aren't.** The server sends two attributes, with the number of tools in the dock and of floors in the stack. Everything else is set by scripts, which is always allowed. To do without `'unsafe-inline'`, those two would have to become class names. An attribute can't pick out what someone types and send it away, as a style element could.
- **The error page of Next.js loses the colors of its buttons,** because it brings a style element. It can still be read and used.
- **Development allows `eval` and style elements,** which React and the error overlay of Next.js need. The choice is made while building, so a production build doesn't even contain it.

## The database

- **Migrations are a list in `src/server/migrations`,** and a database remembers which it has. Each run is one transaction behind one lock, so two runs at once, or one that fails halfway, leave nothing half done. Only add to the end. If the database has a migration that isn't at the same place in the list, it counts as newer, which also catches two branches that each added one.
- **The bucket is made before the tables are changed** (`scripts/migrate.ts`). If a setting for the storage is missing or its key is wrong, nothing in the database has changed yet.
- **The app stops if its database is older or newer** (`src/instrumentation.ts`, before the first request), and the log says which. It also stops without the settings for the storage of pictures, or if one of them is damaged, or only the first upload would show that they're missing. If the storage itself is away, the app starts: everything but pictures works. Throwing an error there isn't enough: Next.js would go on and answer everything with 500.
- **Next.js also builds that file for the Edge Runtime,** which nothing here uses, and warns about Node's modules in it. `next.config.ts` leaves those warnings out.
- **The app waits for a migration by asking for the same lock,** in its shared form. If nothing is running it gets the lock at once and decides right away. After a minute it gives up.
- **The limits of a connection build on each other.** A transaction that does nothing ends after 10 seconds, so whoever waits for it gets through before giving up at 15. A query may take 30, so a wait for a lock is reported as one. Migrations may take as long as they need.
- **A connection in use has its own error listener,** because `pg` only listens to those that are idle. Without it, Postgres ending one transaction would stop the whole app.
- **Counts arrive as numbers.** `pg` gives `bigint` as text by default, and nothing we count comes near the size where a number loses precision.
- **Times of our own tables are exact to the millisecond** (`timestamptz(3)`), as in JavaScript. The audit log is read from a time and a number, and finer times would be rounded on the way and skip entries. Better Auth's tables have the columns and types it makes itself.
- **Plans, furniture and settings are `json`, not `jsonb`.** Nothing searches inside them, and `jsonb` refuses the character U+0000, which text from a PDF can contain. Names and titles are plain text, which refuses it too, so a request with one there gets a 400.
- **U+0000 is refused or ignored wherever it could reach a query** (`hasNull` in `src/lib/has-null.ts`), or a made-up address would be answered with 500. The ids of Fables have to be real UUIDs for the same reason.
- **A floor without a name belongs to a Fable without a house.** Each floor is a row in `fable_floors`, the main floor first. Before a home has a roof or a second floor, its one floor has no name of its own.
- **A Fable is read with one query,** so its floors always belong to the same save.
- **Postgres sorts by its own rules** (`C.UTF-8`, built in since version 17) and not by those of the system, which differ between Alpine, Debian and the package for tests.
- **Tests share one Postgres per run.** Starting one takes about 0.35 seconds, and copying a migrated database for each file about 6 milliseconds. It doesn't wait for the disk, since nothing has to survive.
- **That Postgres belongs to a process of its own** (`scripts/keep-test-postgres.ts`), which cleans up as soon as its pipe to Vitest closes. Vitest doesn't clean up after Ctrl+C, and this even works after `kill -9`. A signal closes that pipe too. `embedded-postgres` would end the process at once, and its folder would stay. Only if everything is killed with `kill -9` at once does a folder of about 70 MB stay.
- **`embedded-postgres` needs links that npm can't pack,** which its install script makes. Where npm skipped that script, the tests make them.
- **`npm run dev` starts a new worker when the code changes, and lets the old one finish** (`scripts/dev/workers.ts`). Two at once are no problem. The watch mode of Node isn't used: it crashes when Ctrl+C reaches it twice, once from the terminal and once from us.
- **`npm run dev` never replaces a container that exists** (`--no-recreate`), even if `docker-compose.dev.yml` changed, because another checkout may be using it.
- **Whoever starts the containers holds port 15431.** Two checkouts that create the same containers at once make each other fail. Unlike a file, a port is free again as soon as its process is gone.
- **The ports are below 32768,** because Linux gives the ones above to outgoing connections.

## Pictures

The files are in RustFS or another S3 service, and each has a row in `pictures` (`src/server/pictures.ts`). The browser only knows the id of the row. An upload is a picture as it was sent, and a prepared picture is what Claude saw. Only prepared ones are kept.

- **The row is saved before the file is written,** with a random key that nobody outside the server sees. So there is never a file that no row knows about, whatever fails in between.
- **The database itself notes the key of every row that is deleted** (`note_deleted_file`), also when it goes with an account. No code can forget it, and it happens in the same transaction. The file has to go a day later and not at once: an upload may still be on its way, and a backup under way still needs the file.
- **A failed upload deletes its row at once,** which gives its place back. The key is noted, in case the file arrived after all.
- **Ids are turned into small letters where they come in** (`idSchema` in `src/lib/id.ts`). Postgres takes both spellings for the same id, but a line, a set or `===` doesn't, so one upload could be prepared once for each spelling.
- **A picture never changes,** and a Fable names it by id. So its walls and its pictures always belong together, a duplicate needs no copy, and a save is a few kilobytes.
- **Saving marks its pictures as used** (`markUsed`), in the same transaction and last in the order of locks. It has to change the row even if there is no mark. Whoever deletes an unused picture at that moment waits for this change and then looks at the row again; only locking it wouldn't make them look.
- **A picture that is missing undoes the whole save,** so the check comes after the revision. A save that is repeated after a lost reply is recognized first, even if a picture has gone since.
- **A row may only be deleted when no floor refers to it, but that is checked at the end of the transaction** (`DEFERRABLE`). Deleting an account removes its pictures and its Fables, and the database chooses in which order.
- **The limit is checked when an upload starts, and never when something is saved,** so nobody loses work over it. The person's row is locked while their pictures are counted, or several uploads at once could pass it together. An upload counts as at least 5 MB, because the picture made from it can be larger.
- **There are three messages, because three things help.** At 1 GB it's what takes up more: Fables can be deleted, and uploads that were never read go by themselves after a day. The 2 GB fill up with pictures that nothing uses any more. Deleting a Fable doesn't help there, because its pictures stay for another week.
- **A prepared picture remembers its upload** (`made_from`). If the answer got lost or the reading was cancelled, the browser asks again with the id of the upload, which is gone by then. Without this it would have to send the picture a second time.
- **A search ends if its pages can't be uploaded.** The studio reads a picture as a whole if no floors are found in it, but after a failed upload that would only be a second one that fails.
- **The browser sends each picture once** (`src/components/studio/readings/uploads.ts`). If the server doesn't have it any more, it's sent again without asking.
- **Only uploads can be searched for floors,** because they are deleted afterwards. A picture that a Fable uses must never end up there.
- **The names of the sample's pictures stay for good** (`src/lib/picture.ts`). Saved Fables refer to them.
- **The plan picture is an ordinary address, not something the studio loads first.** A home opens without it, and if it can't be loaded there is a message in its place.
- **Tests imitate the storage over HTTP** (`src/test/fake-storage.ts`), like Claude, so they go through the real S3 client. One runs against a real RustFS, in CI only.

## Building the model

- **Positions** are metres on the floor: x runs right and z runs down the page.
- **Walls within 3 degrees of square are squared up,** since they are almost always meant to be.
- **The scale comes from the longest printed measurements.** Room sizes may run between wall faces or wall middles, and across a small room that difference is large.
- **A home is 0.5 to 200 m along its longer side,** or it's refused as misread. The smallest thing anyone draws by itself, a toilet or a closet, is about 0.9 m, the sample is 17 m, and a floor of a long block of flats rarely passes 100 m. A home drawn ten times too small usually still counts as doubtful, because its doors and windows are too narrow to place. Rooms and stairs outside the walls count toward the 200 m too. The upper limit matters most, because the roof and the furniture are worked out on a grid: at 200 m that takes about a second, and an estimated width of 1e100 m stopped with an error or froze the page.
- **A width of zero counts as no width at all.** The home then gets the usual 12 m and the warning that its size is a guess.
- **Walls traced in pieces are joined across an opening,** because otherwise the opening has no wall to sit in.
- **Wall ends move only along their own line** when corners are closed, so walls stay straight.
- **`findRoof` covers everything the outside walls enclose,** not just the named rooms, which would leave holes over stairs and cupboards. It stops short of the outer faces, because an overhang would shade them like eaves the home may not have.
- **Rooms are filled in a row at a time** (`fillRoom` in `src/lib/plan/roof.ts`): where a row crosses a room's outline is worked out once, not again for every square. The grid keeps half a metre clear round the walls, so filling in the outside needs no check for its edge.
- **Walking moves in hops of 5 cm,** so a slow frame can't carry anyone through a thin wall. When the starting view is chosen, a direction with nothing in the way for 15 m is skipped: it looks out through a doorway.
- **You enter a room at its most open spot, a few steps back from the longest line across it** (`src/lib/house/place-in-room.ts`), which shows most of the room. The line ends at the room's edge, or in a small room you'd be looking out of its door.

## Putting floors together

- **Every reading is centred on its own walls,** so nothing in it says where a floor sits over the next. `src/lib/house/align.ts` tries every shift that puts one outside wall on another, and scores how much wall and how many stairs meet.
- **Walls are matched to within 15 cm,** because upper floors often have thinner walls than the basement.
- **A plan cuts its stairs off at a zigzag line,** so neither floor shows all of them. The bottom comes from the lower plan and the top from the upper one.
- **Two flights that meet at a landing are two stairs that share their upper part.** Someone walking stands on whichever is highest, and both are within a step of each other there.
- **A stair to a floor nobody drew is left out if it starts over another stairwell.** Notes such as "optional loft, up" sit on the drawing of the stairs below, and get read as stairs of their own. They would close the way up.
- **A wall read straight across a staircase is cut where people walk** (`clear-ways.ts`), unless it has a door there. Dashed beam lines and cut-off marks cross the stairs on construction drawings, and now and then one is traced as a wall. Outside walls are left alone.
- **The hole above a stair stops where 2.2 m of headroom is left,** as in a real house. A hole over the whole flight would take floor away from the hall.
- **The main floor is always at height 0 with its middle on the origin,** so flights, sunlight and everything else that knew about one floor still hold.
- **Someone who walks isn't lifted; the house is lowered** (`src/components/stage/Lifted.tsx`). Whatever floor you're on lies at height 0, which floor reflections and fog rely on. Floors below then count as underfoot and are left out of reflections by themselves.
- **You change floors at about eye level with the next one,** a little later than halfway either way, so standing on the stairs doesn't switch back and forth.
- **Only floors at height 0 reflect** (`isUnderfoot` in `floor-shader.ts`). The mirrored picture is wrong for any other height.
- **A step that ends over a drop is refused** (`standAt`), which does the work of railings. The railings themselves are only drawn.
- **A handrail reaches over the post at its end, and the next one starts behind it** (`railAlong` in `src/lib/house/shell.ts`). If both covered the corner, their tops would flicker through each other.
- **Upper floors and the roof stay hidden during the flight in,** because it comes down through where they'd be. They appear at the door, with the camera already looking inside.
- **The ground lies inside the floor of the main storey,** 3 cm below its surface. That's why it hides no basement and needs holes only for stairs and window wells.
- **Nothing may lie at exactly the height of a floor,** or the two flicker through each other as you move. The tops of the walls below stop 6 mm short (`blockUnderFloor`), while their sides go all the way up, so no line shows between storeys outside. A well's concrete replaces the white edge of the floor beside it (`walledSides`) for the same reason.
- **An unseen sheet under the ground keeps the sun out of the basement.** The ground itself doesn't cast shadows, because it would shade itself in stripes.
- **Every basement door has a pit of its own, as wide as the door, and the outside steps start in it** (`wells.ts`). Steps are often narrower than their door, and the sky would show beside them. Where pits meet, no wall stands between them. Pits and window wells start in the middle of the wall, or a slit of sky would show at the threshold, and they end where another part of the basement begins.
- **The ground isn't faded in photos of a home with a basement.** The faded ground is one round sheet, which would close the stairwell.

## Roofs

- **Another roof leaves the floors as they are** (`changeRoofs` in `src/lib/house/house.ts`). What's made from the floors, such as furniture and stairs, looks at them and not at the house, so it isn't made again.
- **A roof is made of simple ones that run into each other,** each over the largest rectangle left. Where they cross, they make the valleys by themselves.
- **The corners of a roof face go counterclockwise, seen from outside.** That gives the direction it faces, and with it its light. A gable that faced into the attic was lit like nothing around it.
- **A part that sticks out gets a ridge in the direction it sticks out,** and reaches halfway into the main roof, so its far end is hidden.
- **Lower roofs lean against the storey above** if they're narrow, and rise no more than a metre, to stay under its windows.
- **The roof stands on the outer faces of the walls.** `findRoof` stops short of those, so 10 cm is added. That's only right to within 5 cm, so walls may stick out a little. `LIFT` holds the roof high enough to cover their tops up to a pitch of 12 in 12. With less, they showed as a dotted line above the eave.
- **Where a wall is close to the edge of a roof, the roof ends at that wall** (`flushWithWalls` in `src/lib/house/roof-shapes.ts`). A gable up to 5 cm in front of its wall left a gap that showed as a dark line from below. It ends half a centimetre behind the wall's face, or it would flicker with the wall of a storey above.
- **The grid under a roof is filled row by row** (`maskWithin` in `src/lib/house/mask.ts`). A floor with slanted walls is covered by one slab for each 10 cm, hundreds in all, and only one or two of them lie in a row. Asking all of them for every spot took 6 seconds for a very large home with 16 sides and three floors.
- **No roof hangs below a ceiling** (`keepAboveCeilings` in `src/lib/house/roofs.ts`). Where simple roofs run into each other, the overhang of one ends up above a room or a porch of its own storey. On a steep roof, its boards reached through the ceiling as white beams. Only what's below the ceiling is cut away, so nothing changes outside. The cut takes in a centimetre more than the ceilings, because a board may lie exactly on their edge.
- **Lower roofs are cut off at the walls of the storey above** (`cutAtHouse` in `src/lib/house/roofs.ts`). The added 10 cm and the overhang would otherwise stick into its rooms. The cut lies 2 cm inside the wall, so no gap shows from outside.

## Finding floors

- **Construction sets repeat every floor** as framing, foundation and bracing plans. They have the right outline but no doors or rooms, so the finder is told to skip them.
- **Of two drawings of a storey, one three times larger wins.** The small one is a thumbnail from a cover sheet. Drawings of similar size are kept as versions.
- **The finder is asked what the front view shows, not which way the ridge runs** (`seen_from_front`). Asked for the direction it often got it wrong. Turning the answer into a direction assumes the front is at the bottom of the plans, as it almost always is.
- **It's asked for the slope of the small gables too,** though nothing uses it. Decorative gables are often marked in the front view, and without a place of their own their slope ended up on the main roof.
- **The finder thinks harder than it needs to for finding floors,** because the roof's marks are tiny on a whole page. It costs a twentieth of a cent more.
- **At most 20 pages are searched.** With more pictures in one request, Claude accepts only smaller ones.

## Sunlight

- **The sun's position** uses the low-precision formulas of the Astronomical Almanac, good to about 0.01 degrees until 2050.
- **The horizon is at -0.833 degrees,** because of the sun's size and the way air bends light.
- **A day has two clock offsets when the clocks change,** the one of the day before and the one of the day after (`dayIn` in `src/lib/sun.ts`). The first counts until the change. The hour that a clock skips in spring shows the sun of the hour before it.
- **The test for those days uses positions from NASA's JPL Horizons,** without the bending of light by the air, as our formulas leave it out too.
- **The first city listed for a time zone** in `src/lib/places.ts` is the one guessed for a computer set to that zone. Only the end of the zone's name counts, because browsers still use old names such as `America/Buenos_Aires`.
- **Without a city of that zone, the first one with the same clock is guessed.** Vienna is listed before Madrid for that: it's nearer to most places without a city of their own, such as Prague.
- **Browsers don't say which side of the equator a time zone is on,** so `src/lib/southern-zones.ts` lists the southern ones, from the coordinates in the time zone database (`zone.tab`). A city on the other side would put the noon sun in the wrong half of the sky.
- **React never sets the date field while a date is typed** (`src/components/sun/DateField.tsx`). A half-typed date counts as empty or as the year 2. Setting the field to that, even to what it already says, makes Firefox forget the parts typed so far.
- **A step of the playing day counts for a quarter of a second at most,** so the day goes on where it was after sleep or in a tab that was hidden.
- **Shared locations are rounded to a tenth of a degree.** That moves the sun by nothing you could see and doesn't pin down a home.
- **Clock formatters are kept** (`src/lib/sun.ts`). Making one is slow, and playing the day needs several for every frame.
- **The sun's settings know how often a Fable has set them** (`src/components/studio/sun-state.ts`). While the day plays, one more change may already be on its way when a Fable opens. It belongs to an earlier count, so it's refused and the saved time stays.

## The real sky

- **One function turns the plan's directions into the sky's** (`src/components/stage/sky/sky-frame.ts`): x east, y up and z south, turned by the way the plan faces. The sun comes from `src/lib/sun.ts`, like the shadows, never from the package's own calendar.
- **The data is only the view from sea level, looking up.** The package keeps views down at the ground in the first half of its table, and those are left out. Below the horizon, the horizon's colour goes on.
- **The table is a flat picture,** not the solid one of the package. The shader finds the two columns around the angle to the sun and mixes them, which is all a solid picture did for it.
- **The data is base64 inside JSON,** because the comment check refuses `.bin` files. It holds the same numbers, and the server compresses it to less than the plain file.
- **Each spot in the table holds red, green, blue and the red of the haze around the sun.** The haze's other colours follow from its red, as in the package's `GetExtrapolatedSingleMieScattering`.
- **`air.ts` reads the table the way the graphics card does,** so the light in the home matches the sky that's drawn.
- **Brightness follows the plain sky of the same hour.** The real range is far too wide for a screen. The middle of 16 spots sets the exposure, so the glow around the sun doesn't darken everything else.
- **Sunlight from straight above counts as white,** as it does to a camera. At dusk `DUSK_BALANCE` adds blue, because the data holds three colours of light, not all of them, which turns the blue of dusk to purple.
- **The sky's brightness levels off** below `BRIGHTEST_SKY`. Otherwise the glow around a low sun washes out to white and hides it.
- **The sky is never drawn for a sun lower than -4.5 degrees.** The data gets too coarse and dim, which would show as jumps, so from there dusk fades into the plain night.
- **Indoor light takes only half of the sky's tint,** and none at night, because walls and floors take the edge off it as light bounces around.
- **The sun is brighter than anything else but far below the truth,** which would drown the glow around windows. A little glare keeps it from being only a small dot.
- **The dome turns with the camera, never gets closer and is always as far off as can be.** It uses no more than the camera drawing it, so floors can reflect it too. Floors brighten it by the same amount as the flat sky, which it matches in brightness, and they blur the sun's small disc into the shine of its lamp.
- **A sheet over the ground fades it into the sky,** the way fog does with a flat one. It's drawn over the shadows on the ground and behind the glass (`draw-order.ts`), so there's no haze over the home.
- **The fog moves out of sight instead of going away,** because without any, every material would have to be made again.
- **From above the sky stays flat,** and it fades in with the flight down. It also fades in over 0.8 seconds once it has loaded.
- **The shaders are ready before the sky is shown,** so its first frame isn't held up. A shader belongs to the kind of buffer it draws into, so they're made for the view and for the floors' mirror (`load-sky.ts`). If anything fails, the flat sky simply stays.
- **The sky's data must match checksums kept in the code** (`src/lib/sky-data.ts`). Data damaged without a change in size would otherwise draw a sky in the wrong colours instead of leaving the flat one.
- **A little noise hides the steps between dark colours,** which would show as bands at dusk.

## Loading the home

- **The page from the server has `inert` until React is running** (`DropArea.tsx`). It's drawn seconds before its buttons work on a slow connection, and clicks until then would be lost.
- **After that, tools work before the home is there, instead of staying off.** They only change what will be shown, which the 3D view reads when it starts. The camera is put above the home before the first frame, so a walk that was asked for early sets off from there. Only a photo needs a picture that exists.
- **The words are timed by the style sheet,** because on a slow connection they're needed before any script runs. They aren't read out, since a screen reader only announces what changes later. A second, hidden line does that.
- **Three.js isn't in the first scripts.** `use-photo.ts` once brought it in for one check, and the dock was dead until all of it had arrived.
- **One warning of three.js is left out** (`clock-warning.ts`). React Three Fiber still uses its old clock, so it stood in the console of every page. It can go once React Three Fiber has moved on.
- **The 3D view's code is asked for again after Try again** (`StageSection.tsx`). React's `lazy` remembers a failure for ever.

## Drawing the home

- **Frames are only drawn when something changes.** Anything that starts a movement calls `invalidate()` to ask for the first one, and `Walker` asks for the next while a key is held.
- **The first step after standing still counts as one ordinary frame.** The time since the last frame covers the whole pause and would make you jump. Taking no step would lose a quick tap.
- **Shadows are only redrawn when `Sunlight` renders or while the walls rise.** They depend on the sun and the home, not on where you look from, and drawing them for every frame of a walk doubled its cost.
- **The browser can take the graphics card away,** for example during sleep. A `WebGPURenderer` can't go on after that, so `StageCanvas` starts a new canvas with a new renderer. Someone who was walking carries on from where a walk starts. If it happens twice within half a minute, the message comes instead, or a card that can't draw this home would start again for ever.
- **With WebGPU, the device itself is asked whether it's lost** (`when-lost.ts`). Three.js leaves out losses with the reason `destroyed`, but Chromium gives that reason also when nobody destroyed anything, and the picture stayed empty.
- **The message without a 3D view asks for two minutes of patience.** When the graphics process of Chromium crashes, it blocks 3D for the whole site for about that long, and a reload doesn't help. Browsers don't say in a dependable way whether that or a setting is the reason, so one message covers both.
- **What went wrong is only worked out after a failure** (`findTrouble` in `graphics.ts`), by asking for a small context of its own. Asking before each start would cost everyone time for the few it helps.
- **Any error while drawing the view counts,** not only a missing graphics card (`CanvasGuard.tsx`). React doesn't see errors in frames, so `FrameGuard.tsx` gives up after five that weren't finished. The rest of the studio doesn't need the view, so it stays.
- **Without the view, `StandIn` walks on the plan.** You're normally moved by `Walker`, which lives in the 3D scene and its frames.
- **`create-renderer.ts` looks for a graphics card itself** and otherwise asks for WebGL 2. A slow software stand-in for WebGPU counts as none, because WebGL 2 on the real card is far quicker.
- **Shaders are written in three.js's own language, TSL,** which it turns into WGSL for WebGPU and GLSL for WebGL 2. `Fn`, `If`, `Loop` and `Discard` are renamed where they're imported, because the lint rules want functions to start with a small letter.
- **A walk builds the shaders of the whole home at its start** (`src/components/stage/early-shaders`). Three.js builds one when something that uses it first comes into view, which froze the first look around by up to a quarter of a second. It waits for two frames that want the same shaders (`settled-wish.ts`), because in development React disposes every material once after the first. It happens in the background, so starting a walk takes no longer. New lamps, materials or a change of quality build them again.
- **`WallShaders` also builds the shaders that mirrors and panes have without a reflection.** While one reflects, its own material is out of the scene, and the walk's early build can't find it.
- **Only one thing builds shaders early at a time** (`take-turn.ts`). Two calls of `compileAsync` at once share their state in three.js, and one of them fails. The materials of the mirrors wait for their turn to be disposed, too: on WebGL 2, `compileAsync` never ends if a shader goes away while it's being built. `give-up-when-stuck.ts` covers the other materials. It counts frames, not seconds, because WebGL 2 doesn't get on in a hidden tab.
- **`compile-early.ts` lends the renderer the depth of its target.** `compileAsync` asks the renderer and not the target whether there is depth, and ours has none. WebGPU would build shaders that no picture can use.
- **Small canvases that become textures are drawn on the processor** (`willReadFrequently` in `src/components/stage/canvas-texture.ts`). WebGPU otherwise holds the page up while it fetches the drawing back from the graphics card.
- **All solid walls are one shape** (`src/components/stage/wall-geometry.ts`). As separate blocks with a material per side they took hundreds of draws. Corners 8 to 11 of a three.js box are its top side.
- **The walls are drawn twice, first as distances alone** (`createRisenOutline`). Three.js draws by material, not from near to far, and on a walk most rooms on every floor are behind a wall. Knowing where the walls are first, the graphics card skips the costly colours of everything they hide. The outline lies a hair further back, so the walls themselves always pass. Doing the same for floors, ceilings and furniture didn't help.
- **Two extra lamps shade walls by the way they face,** and cast no shadows. Without them the corners between white walls can't be seen.
- **The roof casts a shadow though it isn't drawn,** so the sun only gets in through openings.
- **On High, a sun shadow gets softer the further it is from what casts it** (`src/components/stage/sun/soft-shadow.ts`). The shader looks around for what blocks the sun, then blurs by how far off that is. The blur is twice as wide as the real sun would make it, because the true size looks too sharp. Everything is measured in metres, so homes of all sizes look the same.
- **What blocks the sun only counts if it's within the width of the sun as seen from there.** Otherwise a wall nearby would make the edge of a far shadow sharp, and the other way round.
- **Each look-up allows for the slope of the surface,** more the further it is from the middle. Without that, a wide blur makes stripes on surfaces the sun hardly grazes. Allowing the same everywhere would let light in along the foot of a wall.
- **The filter is set on the lamp** (`shadow.filterNode`), so everything that receives shadows gets it. Three.js reads that property but doesn't document it. If an upgrade drops it, shadows go back to the same edge everywhere, without an error.
- **The filter turns off comparing on the shadow map,** because it needs the distances themselves. Low keeps the comparing kind, which smooths for free, on a map with a quarter of the pixels. A lamp can't change its map, so changing the quality makes a new one.
- **While the sun moves on High, its shadow map covers twice the width** (`use-is-turning.ts`), so the home fills a quarter of it. Filling the whole map for every step took 9 ms on an integrated Radeon, and this takes 3. Shadows are half as sharp until the sun has rested for a moment. Nothing is made again, because the map keeps its size.
- **Each extra sample of a still view turns the shadow's look-ups further,** like those of the corner shade, so their grain is averaged away.
- **The plain picture and the floors' mirror use a small blur** (`sun-softness.ts`). It's a value and not another shader, so a slow machine isn't held up when it changes to the plain picture.
- **Window panes stay separate,** so the ones further away are drawn first and show through the nearer ones.
- **Panes turn into mirrors at low angles** (`glass-material.ts`), by covering more and showing less of their own colour. `transmission` would draw the whole home once more.
- **Window frames look the same from both sides** (`src/lib/plan/window-frames.ts`), because a wall doesn't say which of its sides is outdoors.
- **The casing goes right through the wall and lines the opening.** Paint on a window frame therefore colors all of its woodwork.
- **The sill starts at the height of a worktop,** so it lies on the counters below a kitchen window and not inside them.
- **Doors and passages have the casing of the windows,** without the sill and down to the floor (`src/lib/plan/casings.ts`, `door-frames.ts`). It goes through the wall like theirs, so one frame shows in both rooms.
- **A casing ends in the middle of a wall that stands in its way,** or its edge would show in the room behind. If the wall reaches the doorway itself, the frame goes on beside it, at least 3 cm wide. Two openings next to each other share what's between them, because two casings in one place would flicker. At the free end of a wall, the casing covers the end by 4 mm for the same reason.
- **Over a stairwell the frame stays inside the wall,** so nothing hangs over the opening. Window wells and pits don't count, since their frames are outside.
- **Only the front door has a leaf** (`src/lib/house/open-leaf.ts`), the first one that `findFrontDoors` finds on the main floor. Its best place is against the nearest side wall, because it can be seen from outside there. Flat on its own wall it can only be seen from inside and from above. If neither is free it's left out. A doorway of more than 1.25 m gets two leaves, or none if only one fits, and one of more than 2 m counts as a sliding door and gets none.
- **The front door blocks nobody.** It isn't in the lists of what stands in the way, so walking, the flight in, furniture and the plan are as they were, and it can't shut anyone in. In the corner behind it, you can walk through it.
- **Furniture counts even while it's hidden,** or the front door would change sides whenever it's switched off. If someone puts a piece where the door stands, the door moves to its next place, or goes.
- **The garage door hangs 18 cm into its opening** (`garage-door.ts`), still above everyone's head. Rolled up completely, it couldn't be seen from outside. That part is as deep as the wall, so it shows on both sides of the lintel. The roll is made of six turned boxes, because everything else in that shape is a box and has as many corners.
- **Doors are a shape of their own beside the frames** (`DoorsAndFrames.tsx`). A change of furniture can move the front door, and the frames needn't be made again for it. If the door stays where it was, its shape stays too (`onShow` in `standing-doors.ts`), and keeps its light. That takes one more draw on the floors that have such a door.
- **A door is painted apart from its frame** (`src/lib/plan/paint/doors.ts`). Both are saved with the middle of the opening as their place, and `part` tells them apart. The handle keeps its colour. The list of surfaces has only the doors that are drawn (`src/lib/house/doors-to-paint.ts`).

## Moving like a game

- **While you move, a second, softer picture is drawn** (`soft` in `src/components/stage/effects/Picture.tsx`). Nearly all the cost of a frame is in its pixels, and in motion nobody can count them. Both pictures keep their own buffers, because changing the size of one set, or of the canvas, held everything up for 0.2 to 1.4 seconds each time.
- **The last step of the softer picture draws on the full canvas,** which is what scales it up. So that step has to look things up by their share of the view (`screenUV`). A pixel of the canvas is another one in the picture, which put the corner shadows in the wrong place.
- **`MotionWatch` compares where the camera is, not which keys are held,** so it covers the flight, the mouse and touch alike. Rising walls count as moving too. A move under a millimetre doesn't count, because a turn seen from above fades away without ever quite ending. The size is the one the orbit controls use themselves.
- **Frames keep coming while the view counts as moving,** even between two events of a slow mouse. Otherwise the wait for the mouse would look like a slow machine.
- **A slow machine gets a third, plain picture** (`src/components/stage/effects/plain-picture.ts`): the home and the film colours, nothing else. Per pixel that's a little under half of the work on High. It draws into a corner of one buffer, so its sharpness can change without anything being made again.
- **The step is worked out from how late frames are,** not found by trying each one, so a very slow machine isn't slow for long. The goal is 13 ms and not 16.7, because a screen only shows whole refreshes and part of a frame's cost doesn't shrink with the picture.
- **A step that doesn't make frames quicker is undone.** The screen may run at 50 Hz, or the browser may hold frames back to save power. It's looked into again only if frames take a much different time and still aren't smooth. Every time that didn't help is remembered, so going back and forth between two can't start it again and again.
- **Frames must be slow twice in a row before anything changes,** at every step and while one is tried, because nothing is given back until the page is reloaded. A very long frame counts as two at most, so one hiccup is forgiven, but stalls that keep coming back aren't. Each judgement covers 0.8 seconds of moving, added up over short steps: shorter ones took chance stalls for a slow machine. A machine that misses 2% of refreshes at random, whatever is drawn, can still end up plainer than it needs. Forgiving that would also accept a steady 55 frames a second. The same goes if other work on the machine ends just as a plainer picture is tried.
- **The pace isn't judged while the walls rise,** because the page is still loading then.
- **Quality drops to Low only once you stand still,** because the shaders it makes would hold up a walk. It also waits until the plainer picture has proved quicker, since Low isn't undone.
- **The softer picture stays once it has been needed.** Making its buffers and shaders anew at every change of the window's size would hold everything up.
- **The plain picture keeps its opacity,** though nothing reads it. Without it, three.js makes no opacity for the shaders of see-through things, and WebGPU refuses to draw them.
- **Floors ask `isSeen` before they look for reflections.** Making other shaders for it would stall the first plain frame.
- **The picture for floor reflections always has the softer size.** It ends up blurred, and one size means nothing is made again when you stop.
- **Leaving can come before the browser hands over the mouse,** so the answer is awaited as an event. Older Firefox versions return no promise.
- **Speeding up and slowing down follow an exact formula** (`src/lib/glide.ts`), so a walk covers the same ground at any frame rate.
- **A click takes the mouse and a drag doesn't,** so both ways of looking around work. The mouse turns you towards where it goes; a drag pulls the room along.
- **Browsers use Esc to give the mouse back** and mostly keep that key press to themselves. If one passes it on, it still doesn't end the walk.
- **A browser may refuse the mouse,** for instance right after Esc. Dragging still works then.

## Painting the walls

- **You paint one side of a wall, up to where another wall meets it** (`src/lib/plan/paint/stretches.ts`). One wall of a plan often borders several rooms, and each room gets its own colour. Walls are cut into more blocks there, so a colour ends inside the wall that stands in the way.
- **Walls traced in pieces are painted as one** when nothing stands between them (`surfaces.ts`). Their ends overlap, and two colours in the same place would flicker. For the same reason the end of a wall that shows at a corner takes the colour of the side it lies in.
- **The outside can't be painted.** A side counts as inside if most of what's just in front of it is under the roof, because walls are sometimes wrongly marked as outer or inner.
- **Each opening has one frame** (`frames.ts`): every side that faces into it, sill included. It belongs to neither room, so it has a colour of its own.
- **A ceiling is painted a room at a time** (`ceilings.ts`). In photos it glows in its own colour, or dark paint would look grey.
- **Paint is saved by its place and whether that's a wall, frame or ceiling,** not by the number of its wall (`coats.ts`). Paint saved without a kind is on a wall. If a later version builds the plan differently, paint whose wall has moved is left out instead of landing on another wall.
- **Each coat knows its floor** (`storey` in `coats.ts`), because rooms above each other share their places. Places are those of the floor's own plan, so paint stays put when another floor is added and the house lines up differently. Paint saved without a floor is on the main one.
- **Esc in the colors switches Paint off, but a click beside them only closes them** (`ActionPicker.tsx`). That click is often on a wall, and the next one there opens the menu of that wall. With a color already in the hand, Esc closes the colors first and puts the paint away the second time.
- **Only the floor you're on can be pointed at.** Pointing goes straight through floors, and would find the walls below your feet.
- **The last coat on a spot is the one that shows,** and only the coats that show are saved.

## Undoing a change

- **A step keeps the floors, the roof and the paint from before and after it** (`src/components/studio/home-history.ts`), not how to reverse the change. A reading replaces all three at once, and this way nothing can be forgotten. What a step didn't change is shared, so it takes little memory. The house is built again when it's needed.
- **A floor that was undone still has its picture,** because the server keeps pictures that nothing uses for a week.
- **Picking a floor that's already in the house only shows it.** It used to put the floor in again as first read, which wiped its paint. A floor is recognized by the id of the picture it was drawn in (`isDrawnIn` in `home.ts`), not by its reading, because one picture can be read several times. Reading a floor again keeps the id, so what makes it new is its answer.
- **The list remembers a floor as it was when another took its place.** Its first reading may be long outdated: going back to that would lose a newer one that was paid for.
- **Changing the roof leaves the floors as they are** (`changeRoofs`). Building them again would raise the walls again and look like a new home.
- **Undo and Redo are only marked as disabled,** like the arrows of the floor stack, so undoing the last step doesn't lose the focus.
- **Ctrl+Y also redoes,** because many people on Windows are used to it. Cmd+Y doesn't, because it opens the history in browsers on a Mac.
- **Tips stay hidden while a message shows,** because they'd cover it.

## Answers that arrive late

An answer never takes over from what someone did while it was on its way. The two rules are in `src/components/studio/late-answers.ts`.

- **A name is only replaced if it's still the old one** (`replaceUnlessChanged`). The duplicate gets its name when you press the button, not when the server answers, or the answer could arrive between choosing the old name and typing the new one. If the duplicate is refused, the old name comes back, unless you typed another.
- **A new reading goes to the floor with the same picture** (`putReadingIn`), wherever it is by then, and changes neither the view nor the floor on show. If an undo took that floor out, the reading isn't put in, but waits in the list of floors, because it was paid for.
- **Nothing starts while something else runs** (`use-latest-job.ts`), so only **Cancel** ends a reading. This is checked where jobs start and not only at the buttons, because files can also be dropped, or chosen in a window that was opened earlier. Progress shows before the first request, or there would be nothing to cancel.
- **Of several files none is read,** because a reading costs money and the browser decides which file comes first.
- **Dragged pictures of the app are marked when the drag starts** (`use-file-drop.ts`). Some browsers also offer a page's own pictures as files. A picture dragged from another page can still be a plan.
- **Links and text are refused while they're dragged,** not ignored. Otherwise the browser would open a dropped link in place of the app.

## Saving by itself

`src/components/studio/saving/autosave.ts` holds the rules. It knows nothing of React, the network or floor plans: it's given a way to send and a way to compare. What the home on show needs for saving is in one object, its desk (`desk.ts`): the Fable's id and revision, what the server has, and what's on screen.

| While a save waits, runs or fails | What happens |
| --- | --- |
| You change more | It goes in the next save. Only one save runs at a time |
| You undo back to what was saved | Nothing is sent, unless a save is running. Then the undo is sent next |
| The tab is hidden | The save starts at once |
| You close the tab | The browser asks, and the save starts meanwhile |
| You open another Fable, or a new plan is ready | Your changes are saved first. If they can't be, you're asked. If you stay, a plan that was read is offered again |
| You sign out | The same |
| You leave in a second way while a question is open | The first question ends as if you had stayed |
| The other Fable can't be opened after all | The home stays, and so do its changes |
| You delete the Fable on show | A running save ends first, and no other starts. If deleting fails, saving goes on |
| You duplicate it | It's saved first, as it was when you pressed. What you change from then on goes to the duplicate. If the duplicate is refused, you're back in the original, and saving waits until you choose where those changes go. If your last changes can't be saved first, no duplicate is made and a note says so |
| The session ends | Saving stops. It goes on once the same person is back |
| Someone else signs in | Saving stays stopped, because each request names its owner |
| The reply is lost | The same save is sent again, and the server recognizes it |
| Another tab saved first | Saving stops until you choose |
| You change more while the other tab's version loads | It isn't shown, your changes stay, and you're asked again |
| Another tab deleted the Fable | Saving stops until you save it as a new one |
| There's no room for a new Fable | Saving stops until there is |
| The server says it can never be saved | It says why, and tries again only after another change |

- **Another home gets another desk.** A late reply still belongs to the old desk, so it can't touch the new home.
- **A save without a reply is repeated exactly as it was,** even if there are newer changes. Nobody knows if it arrived. Each save has an id, and the Fable keeps the id of its last one, so a repeated save is recognized instead of looking like a conflict with yourself. The newer changes go in the next save.
- **The browser picks the id of a new Fable,** for the same reason: a repeated request can't make a second one. It also lets a second floor be read for a Fable that is still being made.
- **The revision is checked in the `UPDATE` itself** (`src/server/save-fable.ts`), so two saves can't both pass the check. For the limit of 50, the person's row is locked before their Fables are counted.
- **Changes are found by comparing references.** Every edit makes new objects and shares the rest, so this costs nothing, also while the day plays.
- **A crash saves too.** When the crash page takes the place of the studio, `useSaving` cleans up as it does when leaving, and that starts a save at once. It can still fail, so the page promises nothing about the last changes.
- **Edits reach the saving code at once,** not after React has rendered (`use-home-history.ts`). A home could otherwise be replaced between a change and the render that shows it.
- **Constant changes are saved every five seconds.** Otherwise painting without a pause would never be saved.
- **While the day plays, the time isn't waited for** when you leave a home, because it would never stop changing. For the same reason a new time alone never makes the next save hurry.
- **An uploaded picture is copied when it's opened** (`document.ts`). A `File` only points at the disk. If it's moved or edited later, it can't be read any more, and trying again would fail for good.
- **Only a small save outlives its tab.** Browsers allow 64 KB for that, so the question before closing is what protects your work.
- **A refusal has a reason the code can read** (`reason` in `src/lib/api-replies.ts`). An old revision, 50 Fables and a deleted one need different answers, and the text may change.
- **At 50 Fables a saved reading is refused too,** though it costs nothing. The home it makes would have no place, and one rule is easier to understand than two.
- **A reading names the Fable it's for.** The server checks that it exists and belongs to the reader. Otherwise the limit applies.
- **The note about a duplicate that wasn't made stays until you close it,** press **Duplicate** again or open another home. The next try to save often works seconds later, and the note would be gone before anyone could read it.
- **A deleted Fable is taken off the list before the list is loaded again** (`use-saved-fables.ts`), because loading it can fail.
- **The small pictures in Your Fables are drawn by the worker** together with the prepared picture, and kept in its row (`thumbnail`), at about 2 kB each. So the web app opens no picture, and there is no second file to delete or back up. A picture from before that has none, and the list shows a sign instead. The sample's pictures are small already, so their own files are used.
- **Deleting has no revision.** You're asked first, and it's meant to win over whatever else was changed.

## Choosing what to paint

- **An action puts a tool in your hand** (`src/components/stage/edit`). The menu and the wheel both list `actions.ts`, so a new action shows up in both. Painting is the only one so far.
- **From above, the top of a wall counts as the side you point at.** You look down steeply, so the inside of a wall is a thin strip, and the walls nearest you only show their backs. The top lights up too, or you couldn't see what you had pointed at.
- **The menu opens when the right button is let go, not on `contextmenu`.** Linux and macOS send that event as the button goes down, and dragging with the right button moves the view.
- **The colors open where you clicked and close once you choose.** From the menu, the color goes on what was clicked. From the wheel it goes on nothing until you click.
- **On a walk you aim with the middle of the view** while the mouse is held, because the browser stops moving the pointer then. The walls are searched again each frame, as walking changes what you face without moving the mouse.
- **On a walk only what's within 3 m is highlighted,** but paint reaches anything you can see.
- **The wheel opens whatever you're looking at,** and hears the mouse before anything else. It passes nothing on, so the view stays still while you choose.
- **Choosing an action on a walk frees the mouse for the colors,** and choosing a color takes it back. If the browser refuses, you can still click with the pointer.
- **A mixed color counts once the browser's color picker closes.** Otherwise dragging through it would lay a coat for every color on the way.
- **Pointing has its own unseen shapes,** which exist only while you paint or hold E. Otherwise every move of the mouse on a walk would search the walls, and light them up.
- **Holding E finds the wall you face only once the wheel is open,** so what the wheel aims at is read when the key is let go.
- **Putting the paint away switches Paint off too,** because the button stands for the tool in your hand.

- **The list of surfaces is a step of choosing that asks nothing** (`isAsking` in `editing.ts`). While it's open, clicks on walls still paint, and Undo leaves it open.
- **It opens by itself only after a color was chosen with the keyboard** (`wasPointedLast`). With a mouse or a finger it stays behind its button. For the same reason a color chosen with the keyboard on a walk doesn't take the mouse.
- **A long wall is in the list of every room it borders,** but it's one surface with one spot, the same as for the mouse.
- **Walls are told apart by the compass,** not by left and right, which stop being true once the model is turned.
- **The color of a surface describes its button and isn't in its name.** Some screen readers read a name again when it changes, and the message has just said it.
- **The mark is drawn over everything, with a dark rim,** or it couldn't be seen behind a wall or on a light one. Its shape and materials are never disposed, and it doesn't count for the early shaders. Otherwise each press of Tab on a walk would build the shaders of the home again, or take one away while it's being built.

## Turning the view with keys

- **I J K L and not letters that stand for something.** They're free in every view, form the same shape as W A S D for the other hand, and lie in the same places on QWERTY, QWERTZ and AZERTY keyboards. They go by place (`KeyJ` in `shortcuts.ts`), and the letters for tools go by what's printed on the key.
- **Plus counts with and without Shift,** because `=` shares its key on some keyboards. With Ctrl or Cmd it stays the zoom of the browser.
- **Arrow keys only turn the model while nothing has the focus,** or a button that turns it. Anywhere else they belong to the control. On a walk they walk, as before.
- **A step is added to what's left of the last one, up to a limit** (`use-pending-turn.ts`). So holding a key turns evenly, however fast the keyboard repeats it. People who prefer less motion get the whole step at once, and at most ten a second.
- **The buttons aren't there for everyone,** to keep the view calm. The line about dragging offers them, and it only goes away for people who have dragged. After that they're in **Settings**.

## Keys that can be switched off

- **A key is a shortcut if it does something from anywhere** and has a button as well: the tools of the dock, M, E, and the keys that turn the home from above. W A S D and J L I K on a walk, and comma and period for a chosen piece, are how you use what's in front of you, so they stay.
- **Only single characters can be switched off** (`withoutSingleKeys` in `shortcuts.ts`). Speech programs type characters by mistake, but never Ctrl, Esc or Page Up.
- **The keys are taken from the tools themselves,** so the tips in the dock and what a screen reader hears follow without a rule of their own.
- **A slider keeps every key that has no Ctrl or Cmd** (`isTyping` in `keys.ts`). Undo still works there, because a slider has no undo of its own.

## Asking before something is lost

- **The answer that changes nothing gets the focus,** so a second Enter by mistake deletes nothing. Esc gives the same answer, and stops there, so the panel stays open.
- **The question names the home in its group and not in its buttons.** A screen reader says the group first, and the row beside it shows the name.
- **After a deletion the focus goes to the next row** and not to its **Delete** button.
- **The photo view remembers the focus before it's drawn** (`use-focus-return.ts`). By the time its effects run, its own button already has the focus. If nothing had the focus, nothing gets it back, or the arrow keys would stop turning the home for someone with a mouse.

## Marks for what's chosen

- **A chosen setting has a line around it** (`--chosen-edge` in `globals.css`), because the lighter gray alone is too close to the panel. The line keeps 3 to 1 even with a white floor behind the panel, and is dimmer than words so that a panel full of them stays calm.
- **Sizes on room names have a color of their own** (`--ink-over-view`). The label lets the floor through, and the usual soft gray would need a nearly solid one.
- **`forced-colors.css` comes last** and holds what a system with its own colors needs. Those systems drop backgrounds, gradients and shadows, so paint keeps its color on the swatch alone, and what's chosen gets the system's highlight.

## Raising the walls

- **Only the drawing changes.** The plan always has full-height walls, so walking and sunlight are worked out as usual.
- **A wall has one place in the wave,** taken from its middle. All of it rises together, so its doors and windows keep their proportions.
- **Flat walls are drawn 2.5 cm high,** so they lie on the floor like the lines of a drawing, and the plan stays flat for a moment so it can be recognised.
- **The clock starts with the first frame drawn,** not when React sets up the view, and that frame is always flat. A stall counts for no more than a tenth of a second, so it can't use up the animation.
- **Every corner's height is scaled in the shader** (`src/components/stage/rising-walls.ts`). Only heights change, so sides stay upright, tops stay flat and the way they face stays right. Sides carry their height as their texture position, so that shrinks with them or the texture would stretch.
- **A wall shape and what raises it are made together,** because React may run a memo twice and keep either result.
- **The unseen roof rests on the lowest wall.** Any higher and the sun would get in under it, or it would shade the flat plan from the air.
- **The sun's shadows fade in before the last wall starts** (`shadeAt` in `src/lib/plan/rise.ts`). Flat, the plan is fully sunlit. By the time the roof goes up, the floors are in its shade, and the sun comes in through the windows as they grow. Switching the roof's shadow on at some moment would make the light jump.
- **A low roof casts its shadow from nearer the sun** (`raiseRoof` in `src/components/stage/use-sun-shadows.ts`). Its shadow stays where it was, but 2.5 cm above the floor is too close for the shadow map, and the floors would show stripes on Low and bright lines on High. The distance shrinks to nothing as the roof goes up.
- **Room names are see-through while the walls rise,** not hidden, so screen readers can still read them out. They fade in but never out.
- **Names on the model make way for each other** (`src/lib/names-apart.ts`). The largest room goes first. All names are placed before any size, so a size never costs a smaller room its name.
- **What was hidden needs 12 pixels of free space to come back,** or it would blink while the home turns.
- **A name that makes way is see-through too,** so what a screen reader finds doesn't change with the camera. A click or tap can't reach it.

## Materials

- **Every material starts with single-dot pictures.** Swapping one picture for another needs no new shader, so nothing is recompiled when the real ones arrive. The dots are read with the same settings as the real pictures (`sampleSmoothly`), because three.js settles in the shader how a picture is read.
- **Materials are painted by code, on the processor** (`src/lib/textures`). Shaders alone would be faster, but a photo is drawn by a different renderer on its own graphics device, so it needs real pictures. The same seeds give the same picture everywhere, which lets the tests check them.
- **Pictures are tinted to the plain colour** using their measured average, so the home keeps its brightness when they arrive and a recipe can mix any colours it likes.
- **Roughness is evened out the same way.** A recipe can use any range, and the material's own setting is divided by the picture's average, so a surface is as rough as before on the whole.
- **The roughness picture is half as wide as the others** (`src/lib/textures/roughness.ts`), which takes a quarter of the memory. Joints get a little softer, but colour and bumps draw their edges.
- **It has four channels though only green is used.** The tracer packs the pictures of a photo into one, and one with two channels turned the walls yellow.
- **Walls are tinted white,** because their corners carry their own colours. The plain colour of `plaster` only sets the ceilings.
- **Failures are forgotten,** both of painting and of downloading the room's picture, so the next home tries again. Until then the plain colours or the even light stay.
- **Each picture is painted in a worker of its own** (`src/components/stage/surface-painter`), so several are painted at once and the page never stalls. The worker is stopped afterwards, which frees its memory.
- **The worker checks the surface's name by hand,** not with a zod schema. The name comes from our own page, and every worker would have to load zod first.
- **Noise is worked out a row at a time** (`src/lib/textures/lattice.ts`). Along a row, everything that depends on the height is the same, so each corner of the grid is mixed once and every pixel only fills in between two of them. Rows are `Float64Array`s that are used again and again, so nothing has to be made for each of a million pixels.
- **The turned layer of `weave` is painted once, in half a picture.** Turned by 45 degrees, every pixel lands on whole steps of the grid, and only every other step is ever used. This is why a picture must have an even number of pixels.
- **Bent noise is read along a path** (`noise-along-path.ts`), because it doesn't follow rows. Tiles skip it wherever no vein shows.
- **The painter writes square roots out,** because `Math.hypot` is slower and only helps with numbers far larger or smaller than these.
- **Texture positions are in metres,** from each corner's place in the home and not from its block. Boards are the same width in every room and run on through doorways, and plaster runs unbroken around doors and windows.
- **The shader hides that a picture repeats** (`src/components/stage/surface-shader.ts`). Boards and tiles are swapped by whole pieces, which leaves the joints where they are. Concrete fades between random parts of the picture.
- **The shader takes its slopes from the unbroken position.** The jump from one board to the next would otherwise pick a tiny version of the picture and draw a line.
- **`SurfaceMaterial` keeps its pictures twice,** in the shader and as `map`, `normalMap` and `roughnessMap`, where photos find them.
- **The shader ignores a picture's own `repeat`** (`updateMatrix`), because it has already divided by the size of the picture. Photos do use it.
- **The picture of a room and the sky share the light** (`src/components/stage/room-light.ts`). Together they're as bright as the sky alone, so the picture never lights up a night or washes out the sun. The picture's light averages 1 from every direction, and a surface gathers pi times that. Its share is scaled by the sky's tone, because a dark blue sky gives less light than a white one of the same strength.
- **Every board and tile starts at a joint** (`src/lib/textures/pieces.ts`), which lets the shader deal them out one by one.
- **Each row of boards in the picture starts further along than the last,** by `SHIFT_PER_ROW`. Photos don't use the shader, so without this the board ends would form one straight line across the room. The shader adds the same shift to land on the start of a board.
- **Noise wraps at the edges of the picture,** because its random slopes sit on a grid that starts over. `weave` adds a second layer turned by 45 degrees, or the grid would show as a pattern like cloth. Turning by swapping and adding whole coordinates keeps the wrap.
- **Wood grain is a cut through a log.** Each board has its own distance from the heart, and the rings it crosses make the arches. Straight noise only looks like streaks.
- **Recipes give heights in metres,** so bumps have their true slope and need no strength setting.
- **Rows near the top and bottom of the room's picture count for less,** because they cover less of the room.
- **An `.hdr` pixel is three colours sharing one exponent.** Its rows are packed by turning a run of equal bytes into a count and one byte.

## Floor reflections

- **One picture serves every floor.** They all lie at one height, so the home drawn from as far below the floor as the camera is above it holds what each of them reflects. This is the technique of drei's `MeshReflectorMaterial`, which would draw the home once per material.
- **The mirrored camera is flipped twice,** once for the floor and once in its picture, so shapes aren't turned inside out.
- **The near side of what the mirrored camera sees is tilted into the floor** (`src/components/stage/reflections/aim-mirror.ts`). See Lengyel, "Oblique View Frustum Depth Projection and Clipping". The cut lies half a centimetre lower, so the undersides of walls are in the picture and no light leaks in below them.
- **The picture reaches 15% further than the view,** so blurring has something to work with at the edges. Half the view's size is enough, because everything in it ends up blurred.
- **Floors and the ground are left out,** because they never show in a floor and would hide the room above. They're hidden by layer, not by visibility, which would also hide anything placed inside them. Instanced, batched and skinned shapes stay in, because their own shape doesn't say where they are.
- **The picture is taken after everything has moved,** the camera included, and before `Effects` draws the view. It never asks for a frame. If the sun has just moved, this draws its shadows and the view reuses them. So what's left out moves to a layer that only the sun sees (`view-layers.ts`). Upstairs, that's the whole floor below, and without its walls the sun would light up the hall until you came down.
- **The picture's opacity holds how far off each thing is:** the share of the way from the camera to the thing that lies beyond the floor. The blur grows with that, and unlike a distance it can be averaged. Smaller and smaller copies let floors blur by any amount at the same cost.
- **The sky counts as 2.2 times brighter than it's drawn,** which is little brighter than a white wall. A real one is far brighter, which is why windows are what you notice in a floor. Its light spreads from the window it comes through, so it counts as 1.5 m high.
- **Whatever touches the floor counts most when edges are smoothed,** or the bright sky behind a far wall would show as a line along its foot. For the same reason the sharp picture has the last word on distance there, and the floor looks one dot further up.
- **Low angles smear the room along the view far more than across it,** which makes a floor look polished and not frosted. No ray may end up under the floor.
- **The reflection replaces the sheen from the picture of a made-up room,** which would otherwise be there twice. What a floor reflects it no longer shows of its own colour. Like varnish, it reflects little from straight above and much more at a low angle; `reflects` in `src/lib/materials.ts` is the most it ever does.
- **Rough spots reflect less, not only more blurred** (`STILL_POLISHED` and `DULL` in `floor-shader.ts`). In front of an even wall or sky a blurred reflection looks like a sharp one, and grout would shine like its tile.
- **From above, floors reflect only the walls and furniture.** There's no ceiling, and behind the home is plain graphite. You only look steeply down, where real floors reflect little, so the walls add a stronger glow and the floor keeps all of its own colour. The sky and ceilings appear bit by bit on the way in.
- **The floors' shaders hold the room even when reflections are off** (`src/components/stage/reflections/room-in-floor.ts`), so switching back can't leave them with an old picture.
- **The reflection is added where three.js sums up a floor's light** (`floor-lighting.ts`), the only place where its own sheen can still be taken away.

## Mirrors and windows at night

- **One more picture at most, for one wall** (`src/components/stage/reflections/wall-choice.ts`). It goes to the plane that fills most of the view, and windows in one wall share it. A wall in between counts, or a mirror in the next room could take the picture from a window you can see.
- **The chosen plane is only given up for one half as large again,** and after fading out. The strength follows time as well as size, because two planes of similar size would otherwise swap at full strength. While it fades, frames are asked for; then they stop.
- **Only the chosen panes get a material that shows the picture** (`room-mirror-material.ts`, `room-glass-material.ts`). They're hidden while it's drawn, and a graphics card can't read a picture it's drawing. All the others keep the material they have on Low.
- **All other mirrors are a little rough,** which blurs the general picture of a room. It has a few small dark pictures on a wall, and they showed as spots.
- **Those shaders are made as soon as there's a pane that could need them,** and again when the lamps or the picture of a room change. The first mirror held up a frame by 30 ms without that. The buffers are filled once early for the same reason, so a single frame after loading draws the home once more.
- **The picture is as large as the softer view and has smooth edges,** because nothing blurs it. Only the part the panes cover is drawn. Its buffer is of the same kind as the view's, so both share their shaders.
- **While you move, the picture fills only a corner of its buffer,** with half the pixels. At night, a window that reflects the room cost an integrated card 5 ms. Once you stop, it's drawn in full.
- **Floors show no mirrored room in mirrors and mirrors show none in floors.** Either would be the view from the wrong place.
- **From above, no wall gets a picture.** You're rarely within 8 m there and look along the walls.
- **Windows only reflect while you're under the roof.** From outside, the bright side of the glass is the other one.
- **Darkness outside follows the sun's height** (`darknessOutside` in `src/lib/daylight.ts`), from just above the horizon to 6° below. By even light it's never dark.
- **A pane's reflection is divided by its opacity,** because blending multiplies it by that again. The opacity itself stays as it is for the window glow.
- **The plain picture turns the reflection off with a uniform,** like that of the floors.
- **A mirror's frame lies further back than the cut behind the mirror,** so it never blocks the mirror's own view.

## Placing furniture

- **`furnish` only knows the plan.** It uses fixed rules and nothing random, so a plan always gives the same layout. Rows of pieces and places are scored, the best is tried first, and a piece that doesn't fit is left out.
- **At angle 0 a piece looks down the page,** and positive angles turn it left. Its place is the middle of its base.
- **Sizes in `catalog.ts` are the true sizes of the models.** `scripts/make-furniture.ts` makes the models to match and stops if one is off by more than 6 mm.
- **"Tall" is 1 m, not the 90 cm of a window sill,** so a tap or the back of a chair may peep over it.
- **Space to use a piece runs in front of it and beside its front half.** At a sink or stove it is slightly narrower than the piece, so the next row can start in line with it. Counters that meet in a corner may share theirs, as in any kitchen.
- **A line-up of kitchen pieces without a fridge exists for walls with windows,** because a fridge is too tall for those.
- **Beds and sofas prefer to face the bottom of the page.** The view from above opens there, where walls hide whatever has its back to you.
- **A room's outline may follow the middle of its walls or their faces,** so `wall-faces.ts` looks for the face at a few depths.
- **All four corners of a box can be inside an L-shaped room while the room's inner corner pokes into the box,** so `isBoxInside` checks the room's edges too.
- **A wall that stops just short of another counts as a way through** (`ways-through.ts`), since those are read as passages or not at all. Past a corner it only counts if a wall carries on in the same line. Otherwise it's open floor.
- **Rooms get what people need most, and the rest only beside it.** A small bathroom gets its toilet and washbasin before a shower, a dining room its table and a study its desk. What belongs together is looked for together (`together.ts`), because the best place for the first piece often leaves none for the second. Without a table, desk or bed, a dining room, study or bedroom stays empty rather than getting a sideboard, bookcase or wardrobe alone.
- **A room with only a toilet is known by the name on the plan** (`only-toilet.ts`), because its kind is "bathroom" too. These are the few names from the ticket and no dictionary: other languages say "WC" as well, or get a shower if there's room. "Bath/WC" is a whole bathroom.
- **Below 5.5 m² the space behind a door is 55 cm deep instead of 80,** and places are tried every 5 cm instead of 10. In a powder room of 1.5 by 1.5 m, a toilet and a washbasin only fit within a few centimeters.
- **In front of a toilet or washbasin there are 50 cm,** as wide as the narrowest way people are led through. With less, both could face each other so closely that nobody reached either.
- **In a home without a dining room or kitchen, the table stays out of the view from the sofa to the television,** or is left out.
- **Only sixteen places are tried for each piece.** Checking that nothing gets cut off is the slow part. Right next to a place that failed, the same would happen again, so those are skipped.
- **Each room only checks what stands within 1.25 m of it** (`room-to-furnish.ts`). No piece in the room, the space to use it or the chairs around a table reach further.
- **Distances near a limit are measured again with `Math.hypot`** (`isShorterThan` in `geometry.ts`). Comparing squares is faster, but it rounds differently. Homes have many places that score the same, so one rounding can move a piece.

## Keeping every room in reach

- **Furniture can't cut off part of a home if it never closes a ring** (`src/lib/plan/furniture/runs.ts`). Seen from the middle of a body, every wall and piece grows by the body's radius, and what's left between them is floor. Things too close together to walk between form one run. A new piece splits the floor just when it touches the same run in two separate places. This follows the edges of the shapes themselves, with a look every 2.5 cm, because squares would miss narrow or slanted passages.
- **Looks are skipped where nothing can be touched.** Each look tells how far off a run is, so the next ones within that distance needn't be made. Two touches can only be separate where one begins, so only those places are compared.
- **Three sets of runs are kept.** One lets people walk round outside. One counts the outdoors as a solid, so nobody has to leave the home to get to another room. The last does so with a little more room to pass, so a narrow gap never replaces an easier way.
- **If it's too close to call whether two touches are one, they count as two,** so the piece is left out rather than a room shut off.
- **Squares are only used to see that a piece doesn't fill a room.** A square counts as open when the straight step to the next one is clear too. Rooms too tight for squares keep every spot where someone can stand (`tight-spots.ts`).
- **Pieces stay clear of both sides of a gap narrower than 50 cm,** so getting in and out stays as easy as it was. Windows count as wall for that. Cut up at its window, a wall seemed to leave such a gap at the corner of the room, and small rooms with a window stayed nearly empty.
- **When furniture appears around someone, `stepAside` takes the shortest walk to clear floor,** never through a wall. Someone right beside a piece may stay, unless it has shut them in.

## Drawing furniture

- **A saved arrangement is drawn as it is,** without checking it against the rules, so nothing a person placed is moved or dropped. An empty one leaves the home empty; only a missing one brings back the rules.
- **An arrangement is measured from the middle of the plan,** where `buildPlan` puts it. A change that moves the walls would leave saved furniture behind, so `src/lib/plan/furniture/pieces-in-home.test.ts` holds both to fixed distances.
- **Reading a plan again keeps its arrangement.** Some pieces may end up in the wrong place if the walls move, but that's easier to put right than furniture that is gone.
- **Some products have a detailed model of their own** (`src/components/stage/products`), found by the store and the start of the name. Maiden Home lists every fabric as a product of its own, so an id would only find one of 90 beds. They are built in code from store photos, in inches, and then scaled to the option's true size. An option far from the shape we modelled, such as a bed without its headboard, gets a general model instead.
- **The Miles and Arcana sectionals are laid out by their size** (`miles-modules.ts`, `arcana-layouts.ts`), because the store sells every length under one name. Miles gets the number of wedges whose width and depth come closest. The store gives the width of the front in some places and of the back in others, so both are tried. Arcana gets the nearest listed layout.
- **An Arcana always has its arm on the left,** because a saved product has only the name, and the side is in the option.
- **A chair sold as a set with its ottoman gets a general model,** because the listed size is not the chair's.
- **Sofas, sectionals and ottomans are put together from the same few parts** (`modular-seat.ts`). The name and the depth say how they're laid out (`src/lib/plan/furniture/seat-layout.ts`), because the catalog only gives the size of the whole. Without a side in the name, a chaise or corner goes on the right.
- **The style comes from the product line** (`seat-styles.ts`), looked up by eye from a photo of each. A longer name goes before a shorter one that it starts with, such as Rio Grand before Rio.
- **The Kova armchair's size leaves out its back cushion,** because the store gives the height of the frame. `statedHeight` says how much of the model that height covers, so the cushion sticks out above it.
- **Beds, tables, shelves, cabinets, stools, benches and rugs have general models** (`general-shape.ts`), built at the product's own size, so legs and boards keep a normal thickness. The category picks the model, and words in the name pick the style: "round", "pedestal", "canopy", "6-Drawer", or a fabric for upholstery. A name that says nothing gets the plainest style.
- **A bed taller than 1.7 m is drawn as a canopy bed,** whatever its name, because hardly any headboard is that tall.
- **A very low bed still has a mattress,** squeezed into its listed height. Some stores list only the frame, but every product is drawn at its listed size.
- **General models get their shades from the product's colour before they are built.** Recolouring by material afterwards would dye the bedding of an upholstered bed too.
- **Armchairs, lamps and oddly sized sofas borrow our own models** (`src/lib/plan/furniture/stand-ins.ts`), stretched to the product's true size and given its colour.
- **A product stays a plain block of its true size** (`src/components/stage/product-block.ts`) when no model is like it, when one would be stretched out of shape, or when it was saved without its category. Colours are stored just as the models' are, or the two couldn't be merged into one shape.
- **The models are glTF saved as `.json`,** with the shapes inside as text. The check for comments refuses `.glb`, and this costs about 14 KB more to download.
- **Colours sit on the corners of the models,** so all the furniture in a home is one shape with one material and takes one draw.
- **So does what each part is made of** (`src/lib/finishes.ts`), as a number in `_FINISH` that counts through `FINISH_NAMES`. Add new finishes at the end, or make `models.json` again. The values themselves aren't in the file, so they can be tuned without the kit.
- **The recipes say which finish a kit material stands for** (`scripts/furniture/recipes.ts`), a model at a time. Kenney uses the same white for sheets and for basins, and the same grey for taps and for books.
- **Metal and polished things reflect the whole light of a room** (`src/components/stage/room-sheen.ts`). Only a small share of it comes from the picture of a room, and at night hardly any. The rest is even light from the sky, which gives no reflections, so metal would be almost black. Their reflections are raised to the strength and colour of both together, which follows the time of day. Rough things keep the little sheen they had, or cloth would look faded.
- **Metal counts as paint until the picture of a room is there,** because it would have nothing to reflect. If the download fails, it stays that way.
- **Cloth and wood have relief but no colour of their own** (`src/lib/reliefs.ts`), because the colours sit on the corners. The shader picks the texture by the finish, so furniture still takes one draw, and smooth finishes read no texture at all.
- **Yarn and grain are coarser than real ones.** On an ordinary screen a pixel covers more than a millimetre from 1 m away, so true threads would never show.
- **Relief fades out before its pattern gets smaller than two pixels** (`relief-shader.ts`), or it would sparkle while walking. Along and across count separately. Grain has nothing fine along its length, so it stays on a table seen at a low angle.
- **Textures are laid in the plane of each face** (`lay-texture.ts`), in metres and before a piece is turned. Laying them straight along an axis would stretch them on the slanted sides of cushions.
- **Grain follows the longer side of a flat panel, not of a connected part.** A table and its legs are one part, so the legs would get grain across them. A panel that fills less than 80% of its box, such as a door frame or a table's side with its legs, lets each face go by its own longer side.
- **Low and the plain picture leave the relief out.** Low has a shader without it and never paints the textures, so its photos are smooth too. The plain picture and the floors' mirror turn it off with a uniform (`relief-shown.ts`), so nothing is compiled on a change of picture.
- **Photos get a plain material for each finish** (`photo-furniture.ts`), because the tracer can't run our shader. Cloth and wood bring their relief as ordinary maps.
- **Faces without any area are dropped.** They face nowhere, so a pixel of one has no colour that can be worked out, and the window glow then turns the whole picture black.
- **Until the models arrive nothing is solid,** since there's nothing to see. A failed download is forgotten, so switching furniture off and on tries again.
- **`Furniture` asks for new shadows when it appears and when it goes,** because nothing else would.
- **It rises with the last of the walls,** so no piece stands higher than the wall behind it. It isn't drawn before that: pressed flat, a blanket and its mattress lie too close together to tell which is on top, and stripes show.

## Flying in

- **Plans don't say which door is the front one,** so `src/lib/plan/front-doors.ts` ranks them. What lies on each side is measured, because walls are sometimes wrongly marked as outer or inner. Rooms may be traced along the walls' faces or their middles, so it looks a little way off first.
- **Of two doors alike, the narrower wins, then the lower one on the page.** The wide one is often a patio door, and plans are usually drawn with the front at the bottom. A wide door into a space nobody named is most likely a garage's.
- **The camera sees through anything closer than 15 cm** (`CAMERA_GAP`), so the path keeps that far from walls and furniture. A camera that starts closer mustn't get closer still.
- **The gap to a wall is searched along each move,** because checking points could miss a corner between them. Along a straight line the gap to a box only ever shrinks and then grows, so the search closes in on the smallest.
- **Panes are far thinner than their walls** in `wallBlocks`, because the camera can be in the recess in front of one.
- **The path never drops through where a ceiling would be.** Coming down inside another wing and out through its open door would.
- **Furniture is avoided at its true height, even while it's hidden** (`src/lib/plan/surroundings.ts`). The path is then the same either way, and nothing lands on you when it appears. Barriers only matter to someone on their feet, so a wardrobe higher than your head has to count as a block too. With one in the way the camera comes down more steeply, at worst straight down.
- **A camera that starts inside a piece or a wall just leaves it** (`blocksAround`). It can't avoid what it's already in, but it still avoids everything else.
- **`planArrival` takes a step of no length** from the usual starting spot, which moves you clear of anything standing there.
- **High up, the same distance looks shorter,** so the flight goes faster there and slower near the ground, which leaves time to see the door.
- **Heading and pitch change separately,** which keeps the horizon level and can't flip the view. The view looks up at the door in good time, or most of what you'd see is the ground in front of it. With no door it looks at the floor until you're below the ceiling, so you never see it appear.
- **Ceilings are one-sided,** so from above you look and fly straight through them. They're hidden while the camera climbs out of a room, where they would be in the way.
- **Zooming in or panning can leave the camera among the walls,** so `src/lib/plan/climb.ts` gets it out over them first. It steps aside from door and window tops, and where it's too tight to climb with room to spare it takes the first way that touches nothing.
- **How far in you are is kept outside React** (`src/components/stage/entry.ts`), because it changes every frame. `Walker` moves the camera before anything that depends on where it is.
- **Where you are is kept outside React too** (`src/components/stage/pose-store.ts`), and it is empty until you've arrived, so the compass stays away during the flight. The compass moves its own marks and names without React, because it needs their real widths to keep them apart.
- **In a doorway you're still in the room you came from** (`src/lib/house/room-at.ts`). Rooms may be traced along the faces of their walls, and then a doorway belongs to none.
- **A room's name on the home from above lets the mouse through** (`use-label-picking.ts`), and the view finds the name under a click itself. On a phone the names cover much of the home, and turning or zooming has to work from there too.
- **The first frame of a flight counts as one ordinary frame,** because the time since the last one covers the whole pause before you set off.
- **The even light changes gradually on the way in,** so nothing jumps when you set off.
- **The hint about skipping is hidden for reduced motion,** because there's no flight to skip.

## The live plan

- **There is one 3D view in all modes** (`src/components/stage/Stage.tsx`). In Plan its frame gets small, and the walker stays as it was, so nothing is loaded or compiled again and the place and direction can't change.
- **The 3D picture fills its frame at any size** (`.view canvas` in `globals.css`). For a few frames after a change of mode, the canvas still has its old size. Without this it would sit in a corner with nothing around it.
- **The camera from above asks the page for its size** (`Overview.tsx`), because the canvas still has the size of the small window when you come from the plan.
- **It stands where all eight corners of the home's box are in view** (`outlook.ts`), with room for the dock and the floor stack. A rule of thumb from width and depth alone cut off homes that are small, deep or tall.
- **When the window changes, it only moves if it's still where it started,** so nobody loses a view they chose. Another floor doesn't move it either.
- **What's left of a turn is taken out before the way back** (`stopTurning` in `use-viewpoint.ts`). The controls let a drag run out over about a second, and would pull the camera off its place again.
- **The marker, the area in view and the names are moved without React** (`use-person.ts`), like the marks of the compass. They lie in layers of their own over the drawing, so 500 pieces aren't drawn again for each step.
- **A place is only complete with its height,** or you couldn't tell someone on the stairs from someone under them.
- **Coming back to a place may overlap a wall by up to one hop of walking** (`stay-or-step-aside.ts`). Someone stopped by a wall touches it, and in a tight corner walking itself leaves them up to 4 cm too close. Without the leeway, going to Model and back would move them.
- **Furniture that loads after you came back leaves you alone if you have room to stand,** because you may well have stopped right beside it.
- **Another home gets a new store for places** (`use-view-mode.ts`), and the old one isn't emptied. The old walker is still there for a moment and writes its place once more, which now goes nowhere.
- **A kept place is found again by its storey** (`carry-place.ts`), not by its number in the list. Undoing a basement moves every floor above it down in the list, and can move the middle and the height of the house. A new reading moves the middle too if it finds other outer walls. So the place is looked up on the picture, which is the same for both readings, or someone in the hall would stand in the laundry.
- **Pressing the floor puts you there, but dragging walks you there.** With a walk to every press you'd get stuck at the first wall. Only the first spot is chosen freely, and it's always in the room you pressed.
- **A walk that is stuck ends early** (`STUCK` in `walk-house.ts`). The pointer can be ten metres behind a wall, and every step of that way would search all walls and furniture again.
- **The area in view ends where the roof does,** not at outer walls, because walls are sometimes wrongly marked as outer or inner. From outside, only what you see of the inside is lit.
- **Of two stairs over each other, the lower half of the one going up is drawn,** and then the one going down, as on any floor plan. Otherwise one would cover the other and you couldn't click it.
- **Outside steps to a basement are only on the plan of the basement.** On the main floor they'd lie in the garden and make the home smaller.
- **A name keeps clear of you** (`name-places.ts`). It moves to the nearest free spot of its own room, so names can't meet, and goes back to the middle once you're gone.
- **The plan takes the larger of two places,** beside the window or under it, whichever shows it bigger.

## Remembering the last view

- **The view is kept under the id of the Fable** (`src/components/fables/last-views.ts`), without its owner. The id is random and the view holds no names, so the next person at the same browser gets nothing from it.
- **A place is measured from its own floor** (`place-on-storey.ts`). In the house it would move when a floor is added on another device.
- **It's written once you stand still for a second,** and at once when the mode or the floor changes or the page is hidden. Your place changes with every frame, and writing to the browser's storage holds up drawing.
- **It never goes through the saving code.** Looking around must not make a new revision, or a second tab would be out of date for nothing.
- **During the flight nothing is written,** because there's no place yet. The view from before the flight stays.
- **A place far from the home, or where nobody can stand, doesn't count,** and the Fable opens in Model. The floor may have been read again on another device and be smaller now.
- **Furniture isn't checked when the view is read.** It loads later, and the walker steps aside for it anyway.
- **The camera from above isn't kept.** A home seen from too close or from behind is a poor start, and one drag brings a view back.
- **Any reply that a Fable is gone deletes its view** (`requestOne` in `fables-api.ts`), so it doesn't matter where it was deleted. Views of Fables that this browser never asks for again go once there are more than 100.

## Changing the furniture

- **The first change copies the furniture on show** (`floor-to-arrange.ts`), because the rules might place the rest differently around the changed piece. The copy goes back into the floor's own coordinates, which don't change when a floor below it is added.
- **Only the piece that is changed is checked.** Otherwise one piece in a bad place, as after a new reading, would stop all other changes. It has to end in a good place, so it can't go from one bad place to another, and turning it where it is only works if that makes it fit.
- **Pieces may overlap by 2 cm** (`footing.ts`). Kitchen rows stand flush, and rounding must not turn them red.
- **The middle of a piece has to be on the floor or inside a wall's gap** (`footing.ts`). The rest may reach out through an outer door by up to a meter, over the garden or a window well, whatever the thickness of the wall. So a doorway always takes a piece, but nothing stands mostly outside where there's no floor. Nothing ever reaches over a room that is open to below.
- **A little floor lies along both sides of every wall and around every room** (`floor-to-arrange.ts`). Rooms may be traced along the faces of their walls or their middles, which leaves gaps that aren't there in the home.
- **What the rules make is kept for as long as the walls are** (`furnish-house.ts`), so another floor isn't furnished again after each change and putting it all back is instant.
- **A change of furniture keeps the house and replaces one floor of it** (`rearrange` in `house.ts`). The materials hang on the kinds of rooms and not on the floors, or every change would paint all textures again.
- **During a drag React does nothing** (`take-hold.ts`). The marks on the plan are moved directly, and the 3D view overwrites the corners of that one piece in the shape that holds all furniture (`movePiece` in `furniture-models.ts`). The shape is made again when you let go, and the shadows with it.
- **A turn that doesn't fit waits for 0.9 seconds before it goes back.** Most furniture stands against a wall, where 45 degrees never fits but 90 often does. So the piece shows red and the next press turns it on from there. Turns that fit count at once, each as its own step. A drag that starts meanwhile takes the turn along.
- **Walls let the pointer through on the plan,** so a piece that ended up in a wall can still be taken out.
- **A finger never changes furniture, a mouse and a pen always can,** whatever the device. A finger needs the pieces as floor to move the person, and would cover a small piece.
- **A click beside a chosen piece only lets it go.** It doesn't move you as well, or you'd lose your place each time.
- **The panel for adding furniture stands under the window and not over the dock** (`add-panel.css`). It stays open while someone furnishes, so it takes the empty space beside the plan. It's still one of the panels of which only one is open.
- **Dragging a piece from the panel is the same as clicking it and then the plan** (`use-tile-drag.ts`). The drag puts the piece in hand, and a pointer that comes onto the plan with its button down counts as pressed there. So a drop that isn't allowed keeps the piece in hand, and a click can still place it.
- **A new piece isn't in the arrangement until it's placed.** It has a shape of its own in the 3D view (`ComingFurniture.tsx`), which is moved without React, so the other furniture isn't made again.
- **A placed piece keeps that shape until the furniture is made again with it** (`coming-piece.ts`). Otherwise it would vanish for a moment, which can be long with 500 pieces.
- **A new piece gets a random id** (`new-piece.ts`). A number would come back after an undo, or be given twice in two tabs.
- **After placing with Shift, the next piece only shows once the pointer moves.** It would stand exactly on the last one, and red right after a success looks like a mistake.
- **With Shift held, comma and period go by the key and not by what it types** (`use-hand-keys.ts`), because Shift turns them into other characters.
- **A swap keeps the back of the piece where it was** (`arrange.ts`), because most furniture stands against a wall and a deeper sofa would otherwise go into it. If that doesn't fit, the same middle is tried. It keeps the id too, so the piece stays chosen.
- **Rugs only get in the way of other rugs.** Everything stands on them, and people walk over them, so no walk or free place counts them. The plan draws them first, or they would hide what stands on them and take its clicks.
- **Browsing goes through our own routes** (`src/app/api/furniture`), so the catalog's token never reaches a browser, and they need an account like everything else.
- **A product a Fable couldn't save isn't listed** (`browse.ts`), such as one more than 20 m wide. The number found still counts it.
- **Store pictures load without a referrer,** so a picture's address doesn't tell anyone where it's shown.
- **You step aside within the room you're in** if there is space (`stay-or-step-aside.ts`). The nearest free spot is often on the other side of the wall.

## Daylight in the rooms

- **Light is stored on the surfaces, not at points in the air.** We tried three.js's `LightProbeGrid` first. Light leaked through walls: a sealed room got about half the light of the sunny one next to it. It also held up an integrated Radeon for 2.5 seconds, and took 7 to 14 seconds in all. Points on a surface always belong to one room, so nothing can leak.
- **Workers trace the light on the processor** (`light-workers.ts`), so the view never waits for it, and WebGPU and WebGL 2 show the same light. Each home gets its own workers. A change of home or furniture stops them, so nobody waits for light that's already out of date.
- **Each point remembers which other points it sees, not how bright they were** (`gather.ts`). When the sun moves or a wall is painted, the light is only added up again, which takes about 30 ms instead of seconds.
- **Every surface has a small sheet in one picture of 256 by 256 dots** (`lay-out-charts.ts`). Points lie on the edges of a surface, so sheets need no space between them. In a home too large for the picture, the points lie further apart.
- **Only surfaces you can see get a sheet** (`lit-outlines.ts`). A home is full of hidden ones: under the floors, inside the attic, where walls meet. A few rays always slip through a seam, so a surface counts only if a tenth of its rays reach the sky or a surface that is already lit. A surface that is hidden in the middle gets a second look near its corners, because the side of a stair opening may show only at one end. Outside faces don't count as light for others, or a gable would light the attic behind it.
- **What isn't measured gets half the even light** (`UNMEASURED_AMONG_MEASURED`), about as much as most surfaces get. Slivers of hidden faces show along edges, and at full strength they glowed white.
- **What lies on the floor has no light points** (`furniture-patches.ts`), such as the feet of a chair. The points lie on the lowest part of a side, and in a basement those under the feet saw open sky. The whole underside of an armchair was lit by it.
- **Only a change of the home's own shape makes its surfaces again.** A surface that is new has no light until all of it is worked out. So `Storey`, `Cap` and `StairFlights` look at the parts of a level they need, not at the level, which is a new one after each change of its furniture.
- **Points stay 3 cm away from the edges** (`find-points.ts`). A point exactly level with the floor sends half its rays under it, and the lowest part of basement walls glowed.
- **A face without a single open point stays unmeasured** (`light-solver.ts`), such as the small end of a rail that touches a post. It has no light to show, and would be black.
- **An outside wall is lit as one,** across its windows and doors, as far as nothing else is built against it (`wall-patches.ts`). Lit piece by piece, the parts above and below a window had too few points of their own and showed as darker rectangles. The ends of walls belong to the wall they're flush with, or a strip would show at every corner. Points of such a wall that lie in the attic of a lower roof see no sky and are left out (`built-over.ts`), or their darkness would show as a smudge above that roof.
- **Light is only smoothed between points that see each other,** or it would spread through a wall that stands on the same floor.
- **Furniture gets a sheet for each side of each piece,** and more where a side has parts at different depths (`furniture-patches.ts`). The inside of a bath would otherwise get the light of its outside, which is dark against a wall.
- **The new light replaces the even light in the shader** (`measured-lighting.ts`), and the lights in the scene stay as they are. Photos read those, so they notice nothing. Lamps without shadows stand in for the sky, so they count as even light too.
- **Every shape carries `lightSpot` from the start,** even before there is any light. Adding it later would make every shader again. A shape without light points at one empty dot, which means even light.
- **Indoors the exposure is five times as long by daylight, as in photos,** and ceilings glow by the same small amount (`photo/indoors.ts`). Rooms lit by real windows are much darker than outside. In 27 rooms of four homes, from tiny windows to glass all around, walls got 4 to 14 times less light than by even light. Twice as long, as we had it before, left white walls brown. At five times they're about as bright as on Low, and the home with glass all around still doesn't burn out.
- **The exposure is the same in every room,** so nothing gets brighter or darker as you walk through the home, and a photo needs no measuring first. Following the light of each room would gain little, because white walls look white in every room with a window, and a room without one should stay the darker one.
- **As the lamps come on, the exposure goes back to twice as long.** The wall behind a lamp gets nearly as bright as its shade, which couldn't be seen with a longer one.
- **What isn't measured is divided by the exposure,** so it keeps its brightness: the sky, the ground and the even light. So are roof shingles and paving (`isOutdoors` in `src/lib/materials.ts`), or a roof in the sun would be white from an upstairs window, below a sky that isn't.
- **The concrete outside a basement is only dimmed where it's bright** (`hideGlare` in `surface-material.ts`). In the sun it was plain white from inside, but divided by the whole exposure like a roof, the shaded parts were nearly black.
- **New light is shown at the full exposure from its first moment** (`measuredShare`), while the exposure itself still grows. With both growing from nothing, rooms got darker halfway and then lighter again.
- **Only the floor you stand on decides whether you're indoors.** On a porch, the room above it is no roof. Photos ask the same question (`roofs-over.ts`), so one taken in the garden isn't exposed like a room.
- **Your eyes take 1.2 seconds to adjust when you go outside or come in.** The exposure changes by the same share in every moment. By equal steps, it would seem to speed up on the way out. For people who prefer less motion, it changes at once.
- **Doors and their frames get light but don't hold any up** (`blocksLight` in `patches.ts`). They're thin and lie on the walls. A point of light on the wall between a frame and the corner of the room was nearly dark, and with 40 cm to the next point it showed as a black smudge. So the garage door doesn't take any daylight from its room either. The sun's own shadows come from the shadow map, which has them.
- **The first light takes 1.2 seconds to arrive,** because it's usually ready just after you've come in through the door, and a quick change there would catch the eye. Later changes take 0.3 seconds.
- **While the sun moves, the fade asks for no frames of its own** (`patient-frames.ts`). Every step of the sun draws one anyway, and more between them made an integrated card fall behind. The fade finishes once the sun has rested for a moment.
- **While the sun moves, the fade is shown 20 times a second at most** (`light-keeper.ts`). Handing the light to an integrated card takes over 3 ms each time, and the steps are too small to see.
- **Corners are shaded less in measured light,** which already darkens them.
- **Outdoors the points lie further apart,** because little changes there from one step to the next.

- **Lamps have a finer sheet of their own** (`lamp-sheet.ts`), with four dots for every point each way. Daylight is soft enough for points 40 cm apart that are smoothed afterwards. The shadow of a plant beside a lamp disappears in both. The finer sheet has the same layout, so shapes need no second set of places, and it holds only how much lamplight arrives. The colour and the hour are a uniform.
- **Only the lamps' own light is that fine.** What bounces off the walls is added up with the daylight.
- **Four corners decide whether a lamp can reach a point's dots.** Most lamps stand behind a wall. Asking for every dot made the light take 10 seconds instead of 4.
- **Close to a lamp the light levels off** (`NEAREST` in `lamps-on-points.ts`). By the true law the wall behind a shade gets as bright as the shade, which then can't be seen.
- **In lamplight, what surfaces reflect takes the colour of the light in the room.** The picture they reflect is the sky, so lamp stands were bright blue at night. Metal is brightened by the colour of the sky as well (`sheenBoost`), which loses its blue as the lamps come on.
- **Every indoor room has a plain lamp on its ceiling** (`src/lib/house/ceiling-lamps.ts`). It belongs to the house and not to the furniture. A home whose furniture was changed has it too without a change to what is saved, it can't count as a piece in a bad place, and it stays when furniture is hidden.
- **A ceiling lamp hangs near the middle of its room,** at least 10 cm from walls, the edges of the room and openings for stairs, and is smaller where there's little space. It's 10 cm high, so its underside is at 2.4 m, above every piece the rules place. Taller store furniture in the middle of a room would touch it.
- **By day, a ceiling lamp glows as faintly as the ceiling** (`CEILING_LAMPS` in `scene-parts.ts`), in photos too. The light from the floor alone left it as a brown disc on white.
- **Its strength grows with the room,** so that white walls get about as bright as beside a bedside lamp. In bedrooms it's half as strong, because the bedside lamps make them pleasant and more light would wash that out.
- **A map of how far each lamp sees decides which points are worth a closer look** (`lamp-reach.ts`). Most lamps are behind a wall. The sample went from 9 lamps to 26, which would have made their part of the work four times as long. With the map, the first light comes about 1.5 seconds later than with 9 lamps, instead of 6. One dot in 150 comes out differently, along the edges of shadows.
- **Until the measured light arrives, and on Low for good, lamps light everything evenly** (`EvenLamps.tsx`). That's a colour added in the shader and not a light in the scene, because photos read those and trace the lamps by themselves. It takes the place of about half the blue light of the night, or white walls would turn grey. It fades as you go outside, since the shader can't tell the outside of a wall from the inside. So on Low, rooms look dark from the garden.

## The plan with the keyboard and a screen reader

- **The plan is an `application`** (`PlanKeys.tsx`). NVDA and JAWS keep arrows, letters and commas for reading the page, unless the focus is in an application or a field. In any other role the piece would never get the arrow keys. What can only be read, such as the names of the rooms, stays outside it, because those readers can't browse inside.
- **The real focus moves to each piece,** and only one of them or the person can be reached with Tab from outside. `aria-activedescendant` would keep one focus and only point at the piece. Screen readers follow a real focus more evenly, and a list promises that its arrow keys choose, but here they move.
- **Esc and then Tab leaves the plan.** Tab belongs to the furniture here, and with 500 pieces that would be a trap. Code editors use the same two keys. The description of the person and the line above the dock say so. Any other key in between makes Tab go through the furniture again.
- **The stairs are ordinary buttons before the person,** so Tab reaches them without going through the furniture, and they don't come between two pieces.
- **Forward is where the person looks, not up on the plan** (`use-stride.ts`). The window shows that view, the white dot shows the direction on the plan, and the same keys do the same after a change to Walk. A piece has no view of its own, so its arrow keys go by the plan.
- **W A S D always walk,** also with a piece chosen. That's the only way to look at a piece from another side without letting it go.
- **The order of the pieces depends on the room you're in and not on your exact place** (`tour.ts`). Otherwise it would change with every step. Rooms follow by distance, and the pieces of a room go around it clockwise.
- **Steps up to a pause of 0.6 seconds are one change** (`nudge.ts`). A change for each hold would still make twenty out of twenty taps. Any other key or a click ends the pause at once, so Undo right after a step takes that step back.
- **Arrow keys skip a piece that just moved only until the page is drawn again** (`forgetOutdated` in `nudge.ts`). Before that, a step would start from its old place. Undo brings back the very same piece, so remembering it for longer would leave its keys dead.
- **A refusal is said once while a key is held,** and again for a new press, which is a question of its own. It also says how far the piece came, so there's no second message.
- **A piece in a bad place may step through other bad places.** With steps of 10 cm it could never get out of a wall otherwise. It gets twice the time before it goes back.
- **A click counts as one of the mouse only if a pointer made it** (`isPointed` in `keys.ts`). Enter, and a screen reader that presses a button, send a click without a pointer, and must not leave a piece hanging on a mouse that nobody uses.
- **The nearest free place prefers what's in front of you** by up to half a meter (`nearest-place.ts`), so the new piece is more often in view. It tries at most about 3,000 spots, in quarter turns along the longest wall. That takes under 0.1 seconds in a full room.
- **A new piece borrows the focus from the panel** (`use-plan-focus.ts`), and Esc gives it back, so you can add a set of chairs without finding the panel again.
- **In forced colors the plan keeps its own** (`plan.css`). Its floors are drawn and stay dark, and the system's highlight can be dark too.

## Lighting effects

- **`Effects` takes over the film curve and smooth edges from the renderer,** which is why the canvas is flat and has no antialiasing or depth of its own.
- **The last step uses `RenderPipeline` with its colours left alone.** A sheet drawn on the canvas in any other way gets its colours turned into the screen's a second time.
- **Only the buffer the home is drawn into is smoothed.** The others hold finished pictures, and smoothing them too would be wasted.
- **A view that stands still is drawn 16 more times, each shifted by less than a pixel,** and the average is shown (`steady-picture.ts`). This smooths what the four samples per pixel can't: edges against bright windows, because it averages after the film curve, and fine patterns inside a surface. It averages light and not the screen's numbers, which would make edges too dark. The last ordinary frame counts as the first sample, so nothing jumps.
- **The extra samples run outside React Three Fiber's loop** (`quiet-refreshes.ts`). Any frame of the loop therefore means that something changed, and starts them over. `FrameWatch` and `PaceWatch` never see them, and labels and floor reflections never see the shifted camera. They only start after three refreshes without a frame, or a day that is playing would be slowed down by them.
- **The softer and the plain picture get no extra samples,** and neither does Low or a slow machine.
- **The camera is shifted in shares of the view, not in pixels.** `setViewOffset` also sets the camera's proportions, and a size from before the window changed would leave them wrong.
- **Corner shade looks in other directions for every sample,** so its grain is averaged away too.
- **Only what gives off light may glow** (`light-glow.ts`): the sky, lit lampshades and bright things behind glass. A white wall can be brighter than the sky outside, so brightness alone can't pick them out. The sky is known by its depth, the others by a mark in the picture's opacity. The last step sets the opacity back so the page can't show through.
- **Glass clears the opacity to 0 and a lit lampshade raises it to 2.** Everything else is 1. Smoothing mixes the marks along edges, and with one on either side of 1, the edge of a window can't be taken for a lamp.
- **The open sky only glows as far as you've come in.** From above, the plain backdrop has the same depth as the sky.
- **The glow takes the place of some of the light it falls on.** Only adding it made bright windows and the walls beside them wash out. It never darkens anything, so a sunny wall beside a dim sky stays as it is.
- **Bright dots count for less in the first step of the blur** (`shrinkSteadily` in `soft-blur.ts`). The sun covers few pixels, so its glow would flicker as it moves across them.
- **Lamps come on as the sun sets** (`lampsAt` in `src/lib/daylight.ts`), from 3° above the horizon to 1° below. On a walk they light the rooms (see "Daylight in the rooms"). From above they only look lit, because the light on the surfaces isn't worked out there, and the ceiling lamps are hidden with the ceilings.
- **Glass writes no depth,** so corner shadows and the distance blur work on what's behind it and the panes never look smudged.
- **Nothing is drawn as far off as the sky,** so a depth of 1 means sky. The graphics card may round it to a hair less, differently from frame to frame, and `isSkyDepth` allows for that. Asking for exactly 1 made windows flicker in the floors: for a frame, the sky in them counted as something dim that touches the floor. The limits for everything else start above a white wall in even light.
- **The glow and the distance blur are worked out at half size,** because they end up blurred. Only putting the pictures together happens at full size, in the last step.
- **The distance blur works like a lens** (`home-focus.ts`, `blur-shaders.ts`). It grows with the aperture and with the difference between one over the distance and one over the distance in focus, up to a limit. From above, `focusOnHome` in `focus.ts` keeps the whole home sharp at any zoom and picks the aperture that looks right around it. The home stands on the origin.
- **On a walk nothing is blurred unless someone turns on Depth of field,** because it hides things people want to see. The choice is saved by itself, and picking a quality level leaves it alone. Only High has it: the sharp and the softer picture show it, the plain one doesn't.
- **What's further blurs by the least of a few neighbours,** which keeps the edges of things in focus out of it, so they don't smear onto what's around them.
- **What's nearer is blurred in a step of its own, past its own edge.** Behind that edge the step for further things fills in what lies around it. Without that, half of a hard edge would shine through.
- **The blur reads single dots of the half-size picture, not a mix of neighbours.** A mix would let a bright wall into the dark behind it, as a thin line along its top.
- **The focus is found by a ray in the scene** (`find-focus.ts`), which hits only what writes depth, as the blur reads it. That leaves out glass, the unseen roof and the shapes for pointing. Photos use the same ray.
- **Pulling the focus counts as moving** (`FocusPuller.tsx`), so the softer picture is drawn meanwhile. A row of full frames could be taken for a slow machine and drop the quality.
- **The focus eases by one over the distance,** as the blur does. By distance alone, going from a wall to the horizon would never seem to end.
- **The softer picture is drawn once when the blur is first needed on a walk,** so its shaders are ready before the first step.
- **The film curve leaves colours alone until they get bright** (`film-color.ts`), because people choose paint here. It's the upper part of the Khronos PBR Neutral curve. The lower part takes 0.04 off all light to cancel the sheen of a room that reflects everywhere. Our even light adds hardly any sheen, so that made paint darker and far stronger than picked. AgX faded it instead.
- **There is one exposure for everything** (`exposure` in `film-color.ts`), and changing it makes no shader again. Skies and backgrounds are divided by it, so they keep the colour they were chosen for. Photos multiply it by their own.
- **Skies and backgrounds are brightened first** (`src/components/stage/effects/before-film.ts`). The film curve fades bright colours, so one meant to look a certain way is run through the curve backwards. The test reads the numbers from three.js's own shader, so an upgrade can't drift from ours.
- **The background changes before the ground and the sky look at it** (`Backdrop.tsx`). Only one frame is drawn after a jump in time, so they would otherwise keep the colour of the hour before.
- **The ground isn't lit; it has the colour of the background** (`ground-material.ts`), so from above there's no horizon at any hour or quality. The sun's shadows and the soft one around the walls are sheets of their own on top. They write no depth, so they catch no corner shadows.
- **On a walk the ground turns to earth as bright as the sky.** It takes a little of the sky's colour, and a dark sky darkens it less than it should, or you'd stand in front of a black hole at night.
- **The sun's shadow on the ground fades out as the sun sets.** An unlit ground would keep it, and at night the sheet that shades the basement would darken the garden.
- **The soft shadow follows the floor's own outline,** not a rectangle around it, which would fill the corner of an L-shaped home.
- **Floors, ceilings and the ground are cut around their openings into pieces that share every corner** (`src/lib/house/join-seams.ts`). A corner in the middle of another piece's edge leaves a crack too thin to see, but single dots of the basement shone through it.
- **Even light has fog too,** so switching sunlight on doesn't make every material again.
- **A flat surface can't shade itself** (`SAME_SURFACE` in `occlusion-shaders.ts`). Far away, one dot covers so much ground that its neighbours seem to stick out, which shows as smudges on plain graphite.
- **The quality is kept outside React** (`src/components/quality/use-quality.ts`), so the page and the 3D view, which React draws separately, always agree. The server can't know the device, so it answers High.
- **Only a frame that came right after another is timed.** A gap usually means nothing moved. If nothing is drawn for two screen refreshes, the view has gone quiet and the next frame doesn't count.
- **Closing a panel of the dock hides it and keeps it mounted,** so a day that is playing carries on while you watch. Clicking the view doesn't close it either, because you turn the home while you set the light.
- **Ambient occlusion is our own effect** (`src/components/stage/effects/corner-shade.ts`) and not `N8AO`, which looks the same but cost about three times as much on an integrated graphics card. It worked the shade out at half size as we do, but then needed three more full-size passes. Ours is applied in the last pass, which is drawn anyway. An effect that needs a pass of its own brings that cost back.
- **A hint goes by what was done, not by how often it was shown** (`used-hints.ts`). Each thing is remembered by itself, so a home with stairs can still say so on a touchscreen to someone who has only learned to move. No account is kept with it: someone else in the same browser may miss a hint, and nothing tells who was here. If the browser keeps nothing, it lasts until the page is closed.
- **The server leaves out hints that can go away.** It can't know whether they were used, and they'd flash up at each visit.
- **Rings and tips follow Tab and the mouse, not only `:focus-visible`** (`use-pointing-mark.ts`). Browsers show the ring of a clicked button as soon as any key is pressed. Here people click **Walk** and then press W, or close a panel with Esc, so the ring and the tip would stay for good and hide the hint. The focus itself stays where it is, and the next Tab, Enter or Space shows it again. Fields and the plan keep the browser's own rule.
- **An open panel takes the focus,** so Tab goes to its first control however it was opened. Closing gives it back, unless you've already moved on. It's noted before the page is drawn again, because a button that hides meanwhile has lost it by then (`use-borrowed-focus.ts`). The mouse is let go too, or a walk would keep it.
- **Every dot takes its samples in other directions, and smoothing evens them out.** A pattern that repeats every few dots makes the same mistake along a whole wall, which shows as stripes. The smoothing follows the surface, so shade doesn't leak around edges.
- **The half-size picture holds distances in 16 bits,** not depth. Reading 32-bit depth 24 times for every dot made WebGPU slower than WebGL on an integrated Radeon. It's written together with the way surfaces face, in one step.
- **Ambient occlusion comes back at once when a slow machine stops moving.** Fading it in would draw a row of full frames after every step, which `FrameWatch` could take for a slow machine and drop the quality.
- **Safari on iPhone and iPad can't hold the mouse at all** (`held-mouse.ts`), and calling `exitPointerLock` there throws. So it's only called while the mouse is held.
- **The home menu stays open when you click the view,** like the panels of the dock, because you turn the home while you try a roof or compare it with the plan. It stays through a change of home too, so you can read the floors of a document one by one.
- **After a change of the roof, the house is only shown from outside, not moved there** (`src/components/studio/use-look.ts`). The view and the place underneath stay as they were, so every way out of the page leads back to them: the menu, Esc, another panel or a reload. Whoever picks a floor, a view or a photo there stays with what they picked. Without 3D nothing moves, because there's nothing to see outside.
- **On a small window, the view makes room for the Roof page** (`home-pages.css`), or the menu would cover the roof.
- **A roof remembers an unusual pitch once another one is chosen** (`unusualPitch` in `src/lib/house/roof-plan.ts`). A document may say 7.5 in 12. The list only offers whole numbers, so that one would be gone.
- **Walls, doors, windows and stairs differ in shape on the plan picture, with white around them** (`FoundParts.tsx`). Colors alone don't help everyone, and the white keeps them apart from a dark photo of a plan. Their size follows the usual width of a door, or the marks of a large plan would run into each other.
- **The focus goes back to the home button when nothing lent it.** The list of floors opens by itself, so there may have been no focus, or the note that opened it is gone (`use-borrowed-focus.ts`).
- **Esc skips a panel you can't see** (`use-open-panel.ts`). The list of floors can open behind a photo, and Esc then has to leave the photo.
- **The progress is announced by a line that is always there,** apart from the note you see. A screen reader can miss a line that appears together with its text, and would read out the seconds of the note.
- **On a walk in a small window, the home button shows only its mark,** so the name of the room fits beside it and the compass below. Notes go below the compass.
- **In a low window the heading of a menu page scrolls away** (`low-window.css`). It would take a fifth of the menu and hide what someone just reached with Tab. In higher windows it stays, and the list keeps that much room free when it scrolls to the focus.
- **In a very small window, such as 1280 by 800 at 400%, an open panel is the whole page** (`low-window.css`). Almost no room is left between the home button and the dock. What's behind it is hidden, not only covered, or Tab would go on to buttons nobody can see. The tool that opened the panel stays in the corner, so a mouse can close it too. A phone held sideways is low but wide, and keeps its panels above the dock.
- **There, the furniture panel steps aside while the plan has the focus or a piece is in the hand.** It only turns see-through, because a hidden control can't take the focus back. The plan gets the whole window meanwhile, and everything else comes back with the next control that takes the focus. With the mouse that's only so while a piece is in the hand, or the dock would be out of reach.
- **On a walk with a finger, the line above the dock doesn't offer the buttons for turning** (`PadOffer.tsx`). Both need two lines on a phone, and those lay over the arrows for walking. The offer stands in **Model**, where everyone starts, and **Settings** has the switch.
- **Beside a low plan, the furniture panel takes the place of the window on the view.** Both together left it room for one row.
- **Esc first hides the tip of a tool, and only the next Esc closes a panel** (`use-tip-dismissal.ts`). A tip can cover what someone who magnifies the screen wants to read. It comes back when the tool is pointed at or focused again.
- **The pointer can move onto a tip** (`dock.css`). Where the dock has two rows, the tips of the lower row stand above the upper one, and tips wait a moment before they change, so the pointer gets there across the other tools.
- **The dock never takes more than two rows** (`--tools` and `--second-row` in `Dock.tsx`). Its buttons share the width that's left, so whatever stands above it can count on its height. In a low window it has one row, unless the window is so narrow that its buttons would get too small to tap. `--over-dock` is the room it takes in a low window.
- **The floor stack keeps room for Outside on a walk too** (`--slots` in `FloorStack.tsx`), so the bar of a floor stays in the same spot in every mode. The bars share the height that's left once the arrows have theirs, so eight floors fit on a phone. Where a bar would get less than 24 pixels, too little to tap, only the arrows show (`floor-stack.css`).
- **A floor's name shows by itself for two seconds after a change,** because a finger can't point, and the stairs and the keys don't either.
- **An arrow at the end is only marked as disabled.** A button that is really disabled loses the focus, which would throw out someone who pressed it with the keyboard.
- **Page Up and Page Down never scroll the page,** also at the last floor and while they're held, or the view would jump away only sometimes. A slider keeps them for itself.
- **Panels scroll in a box of their own, inside the one with the background.** With both on one box, Chromium left out a strip of the 3D view below it, as if the part that doesn't fit were covering it.
- **Quality is judged on 40 frames,** enough that a few slow ones after loading can't tip it. Frames over 25 ms, below 40 a second, make turning and walking look jerky.

## Taking a photo

- **Photos need WebGPU.** `three-gpu-pathtracer` 0.0.31 dropped its WebGL version. Devices without WebGPU, or with only a slow software stand-in, get a plain message instead.
- **`three-mesh-bvh` is overridden for drei,** which pins an older version. The tracer needs 0.10, and one copy serves both, so `npm install` needs no flags.
- **`next.config.ts` ignores one missing export, `GPUTimer`.** It arrives in three.js 0.188. The tracer checks for it before using it, but the bundler can't tell. The exception can go once `three` is updated.
- **The photo is drawn from a copy of the scene,** because the tracer rewrites shapes to search them quickly. Pictures on them are shared and must not be disposed of.
- **From above, the roof only faces inwards.** The camera and light from outside pass its back as if it weren't there, and rays from inside hit it, so the sun can't get in. It glows as brightly as the open sky would, or the rooms would be dark.
- **While you walk, the house's own roof is in the photo and the ceilings glow faintly.** Real rooms get light from more bounces and lamps than we trace. Without it, rooms with small windows would be nearly black.
- **Indoor photos are exposed as long as the live view** (`longerIndoors`), as a photographer would, on Low too. The view outside is dimmed to match, so it looks as it does on screen.
- **Hemisphere and shadowless lights become a small picture of the sky,** because the tracer ignores the first, and the second would cast hard shadows that the live view doesn't have.
- **The ground gets a colour of its own in photos** (`inPhotos` in `ground-material.ts`), because there it's lit like everything else. It's worked out from the light it gets, so that it looks as it does in the live view, and it has no sheen. Otherwise it was white in the sun. Window glass is dimmed by the exposure too, or it would look milky. The soft shadow is left out: real light makes one.
- **The ground fades out in photos by a picture of its opacity** (`photo-ground.ts`), because the tracer knows no fog. The ground keeps its own shape for that, with the openings for a basement.
- **A photo draws one more frame first, with the walls at their full height** (`finishRising` in `take-photo.ts`). The view stops when a photo starts, so walls that were still rising would stay half as high, and the rooms empty.
- **Mirrors become perfectly smooth metal,** and window glass is left to the tracer.
- **Each lit lamp becomes a point of light** of the same strength as in the live view, and the tracer follows it. A shade lets that light through, or its own lamp would sit in the dark. The small glowing shade alone would light the room too, but far too grainily.
- **Reflective floors become smoother floors.** The live reflection is a trick of the shader; the tracer reflects for real. The shader that varies repeated floor boards isn't copied either, so a pattern can repeat.
- **Without background blur, a photo keeps the ordinary camera,** so it's the same picture as before. Only Soft and Strong use the tracer's camera with an aperture (`photo-lens.ts`).
- **The aperture grows with the distance in focus,** so Soft and Strong look alike close up and across a room. It stops growing at 4 m indoors, or a photo through a window would blur the whole room away, and at the distance of the home from above. A real lens would blur nothing there.
- **Choosing another blur takes the photo again.** The rays already traced went through another lens.
- **Photos and the live view share `film-color.ts`.** Photos leave the last turn into the screen's colours to their renderer, the live view does it itself.
- **Finished photos are kept in IndexedDB, not `localStorage`,** which holds about 5 MB of text and would fill after a few pictures. If saving fails, the photo is still shown and can be downloaded.
- **Each photo is saved with the id of the account that took it,** never with the address (`photo-store.ts`). It's the account that pressed the button, even if someone else signs in from another tab while the photo is developing.
- **Photos from before that have no owner and are deleted** the next time someone takes a photo or opens the album. Nobody can say whose they were, so nobody may see them, and then nobody could delete them either.
- **The browser's database gets a new version in one step.** If the step is interrupted, the old version stays and the next try does it again. An app from before the step can't open the database afterwards. It says so and changes nothing, so it can't add photos without an owner either.
- **Opening the photos gives up after 5 seconds,** because a tab that holds on to the old version would otherwise keep a finished photo waiting for good.
- **Every person has 20 places, and nothing limits all of them together.** Making room in someone else's album would delete photos of theirs without a word. A full browser refuses the new photo instead, and the booth says to download it.
- **Photos leave the screen when someone else signs in from another tab** (`isSignedIn` in `use-session.ts`), and come back when their owner does. A photo that is developing goes on and is saved for its owner.
- **Each photo gets its own graphics device, destroyed afterwards.** Disposing of the renderer alone leaves its memory in use.
- **A photo is traced briefly and then denoised** (`denoiser.ts`). Nearly all the wait was tracing: 600 samples took minutes and still left grain. Open Image Denoise takes the grain out in about a second. It's shown the colour and direction of every surface as well, so it can tell texture from grain.
- **Weave and wood grain are put back afterwards** (`relief.ts`). They are only bumps, and the denoiser smooths most of them away, however many samples it gets. For each dot, the shader looks at how far the traced picture around it differs from the denoised one, and fits that to the direction the surface faces. The grain of tracing doesn't follow the bumps, so it stays out. Only spots on the same side and of the same colour count. On flat surfaces there's nothing to fit, so nothing is added. The fewer spots count, the less of the fit is trusted. Along edges only a few do, and after **Finish now** their grain alone made black dots. So it never takes more than half of a dot's light either, and **Finish now** waits until every dot has been traced four times.
- **Relief is restored 64 rows at a time,** so a slow graphics card can still draw the page and a cancelled photo stops quickly.
- **If the denoiser can't be downloaded or run, the photo starts over with 600 samples.** That takes minutes, but looks as it should.
- **`Finish now` denoises what there is,** by lowering the number of samples to what every dot already has.
- **The denoiser is wrapped by hand,** because the tracer expects the calls of `oidn-webgpu` 0.6, and with those a pass that fails is only logged. The photo would wait for it forever. Version 0.6 also left marks where its tiles meet.
- **The graphics card is asked for its largest buffers** (`request-gpu.ts`). The usual limit is too small to denoise photos over about 8 million dots, which a big, sharp screen reaches.
- **The denoiser's file is text** (`public/denoiser`), like the sky's data. It's downloaded when the first photo starts, and is there long before tracing ends.

## The furniture catalog

These are about `services/catalog`. What it does is in [its README](../services/catalog/README.md).

### Talking to stores

- **Addresses are checked as part of connecting** (`src/net.ts`). A store controls its links, redirects and DNS, and any of them could point at our own network or a cloud's metadata service. Checking a name before connecting would let it change its answer in between.
- **A 401 or 403 for `robots.txt` means stay out, and a server error means we can't know.** Any other missing file allows everything. A failure isn't remembered, so the next run tries again.
- **Matching a `robots.txt` pattern never backtracks** (`src/robots-pattern.ts`), so a hostile pattern costs nothing.
- **A 200 without any addresses isn't an empty shop.** "Checking your browser" pages look like that.
- **Being refused says nothing about a product,** so its page isn't marked as looked at.

### Sizes and categories

- **Raise `PARSER_VERSION` when a change could give a different size.** Otherwise sizes from the older reader stay.
- **A listing without a size doesn't erase one found on the product's page.** Only reading the page again does.
- **A size counts for an option only if it is about that option or all options share it.** Options of different lengths can still share a height, and a sofa stays as deep as it gets longer.
- **Two bare numbers are read with the longer one as the width,** or as the depth of something you lie on, because the text doesn't say which side is the front.
- **The height of a sofa's back is used when no other height is given,** because that is how tall it stands.
- **The rule whose match ends last names the product** (`src/taxonomy`). In English the last noun names the thing: a "table lamp" is a lamp. The earlier rule wins a tie, which is how "coffee table" beats "table", so keep specific rules first.
- **A lamp or mirror whose name doesn't say where it goes has an unknown mounting** (`mounting.ts`), and the app leaves it out. Guessing "floor" would put pendants on the ground. Other furniture stands on the floor unless its name says otherwise.
- **The migration that adds the mounting only marks what is surely on the floor.** The rest stays unknown until its store is read again, so for a while a few lamps are missing rather than wrong.
- **Tags are ignored.** Stores tag pillows "Sofas" so that people find them there.
- **A price of zero means no price.** Stores print 0.00 for things you configure first.

### Keeping it straight

- **Reading a store again only writes what changed,** plus a note that each product is still listed (`src/ingest/save-listings.ts`). Writing a product's text again would rebuild its search words, which is the slowest part of saving.
- **A run left open by a dead worker is closed only when its store is claimed again,** so a live run is never mistaken for a dead one.
- **A lease's token goes up each time it changes hands,** and every write checks it. That is what stops a slow worker from overwriting a newer one.
- **The publication gate runs in the transaction that made the change, with the products locked.** Otherwise two workers could publish different halves of an update.
- **Products are always locked before their pictures,** so mirroring can't deadlock with a run saving the same product.
- **`published` is never cleared,** so a home saved with a product still opens after the store drops it.
- **Size, price and stock are on the same row** (`product_variants`), so filters always judge the same option.
- **Taking a picture moves its next attempt into the future.** That keeps other workers off it, and frees it if the worker dies.
- **Pictures are re-encoded,** which drops anything hidden in them, and named by their fingerprint, so what is behind an address never changes.

### Answering

- **Counting trusts the publication gate.** A published product always has an option that can be placed, so options are only looked at when a filter asks about them (`src/read/search-sql.ts`).
- **`OFFSET 0` keeps a narrow search narrow.** It makes Postgres check the options of each product in the category, instead of reading every option in the catalog. Without a category, store or words, reading them all is faster.
- **A page is chosen by its sort value first,** and only its own products are then read in full.
- **Kept answers go stale by age alone,** so every copy of the API catches up without being told. `Age` counts the time in our cache towards the caller's two minutes.
- **Answers are `private`** because they need a token.
- **Without a token, requests from browsers are refused.** Any website can make a visitor's browser call their own computer.
- **`src/contract.ts` imports nothing else from the service,** because the app's build includes only that file, and `src/rooms.ts` for a test.

### Running it

- **One image runs the API, the worker and the migrations** (`dist/api-main.js`, `dist/worker-main.js` and `dist/migrate-main.js`).
- **Migrations are TypeScript,** because the comment check refuses files it can't read, such as SQL.
- **`rustfs-permissions` runs first** because RustFS is user 10001, which can't write to a new volume until it owns it.
- **The worker gets 30 seconds to stop,** enough to finish the batch being saved.

## Building and releasing

- **`scripts/collect-licences.ts` lists more packages than are shipped.** It takes every installed package from the lockfile that isn't only for development, and all that Next.js brings along in `next/dist/compiled`, because nothing in the build's output says reliably what ended up in it. A notice too many does no harm, one too few does.
- **It reads what is installed on the computer that builds,** so sharp and libvips are listed for that system. The image is right because each architecture is built on its own kind of machine.
- **The texts of the LGPL and the GPL, version 3, aren't in `licences.txt`.** libvips comes without them, and only the image contains libvips. The base image has both texts, and CI checks that they're still there.
- **`NEXT_OUTPUT=standalone` is only set in the Dockerfile.** `npm start` doesn't work with that output.
- **The image has whole packages for the worker** (`scripts/copy-worker-packages.ts`). Next.js only copies the files that the web app needs, and the worker runs from its TypeScript files, which Node reads as they are. If a package is missing from the list, the Container job fails, because the worker can't start.
- **The image has no shell or package manager** (the distroless base in `Dockerfile`), so there's less to attack and update. To look inside, start its Node: `docker run --rm -it --entrypoint /nodejs/bin/node floorfable`.
- **The release pull request's checks wait for someone to approve them.** GitHub does that for pull requests opened with the default token. Starting them from the release workflow wouldn't help, because the rules on `main` don't count checks from a run started that way. The way around it is a GitHub App or a personal token to look after.
- **The image is published by the same workflow that makes the release,** because a tag made with the default token doesn't start another one.
- **`.release-please-manifest.json` keeps its line breaks.** release-please copies the layout it finds, and the format check refuses the file on one line.
- **Each architecture is built on its own kind of machine and joined afterwards,** because emulating ARM is many times slower.
- **Actions and base images are pinned by checksum,** so a moved tag can't change what runs. Dependabot updates them, a week after a new version appears, so a stolen package has time to be noticed. Security fixes don't wait.
- **Tests may take 30 seconds each.** The ones that fly through every furnished home pass 5 seconds on a busy machine.
- **Dependabot leaves `three` below 0.188** because `postprocessing` needs it to. We no longer use that package, but `@takram/three-atmosphere` asks for it.
