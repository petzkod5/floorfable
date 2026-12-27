# Self-hosting

**Only invite people you trust with your Anthropic credit.** Floorfable reads one home at a time for each person and lets two more wait, but only [designs](#designs) have a limit for a day. So one person could use up all your credit. Before you let anyone in, set a monthly [spend limit](https://platform.claude.com/spending/spend-limits) in the Claude Console. It's the only hard stop, and it holds for everyone together. [Admin](admin.md#managing-people) shows what each person cost, and can block them.

You need:

- [Docker](https://docs.docker.com/get-started/get-docker/) in a current version, and up to 5.5 GB of memory for it
- an [email service](#sending-email) or [another way to sign in](#signing-in), or nobody can create an account
- a [key for Claude](https://platform.claude.com/keys/api-keys)

<a id="settings"></a>

## Run it with Docker

One file, `docker-compose.yml`, starts everything: the web app, the worker that reads plans, a database (Postgres) and storage for pictures (RustFS). Only the web app can be reached, and only from the same computer.

1. Open the [newest release](https://github.com/petzkod5/floorfable/releases/latest), download **Source code (zip)** and unpack it. Copy `docker-compose.yml` and `.env.example` from its top folder to a folder of their own. The second one may be hidden, because its name starts with a dot.
2. Copy `.env.example` to `.env` and fill in these settings. The file explains all the others. Never commit your copy.

   | Setting | Value |
   | --- | --- |
   | `BETTER_AUTH_URL` | The address people open. It must be https, except `http://localhost:3000` on your own computer |
   | `BETTER_AUTH_SECRET` | At least 32 random characters. Changing it signs everyone out and ends every invite |
   | `ADMIN_EMAILS` | Your own address, or nobody can open **Admin** |
   | `POSTGRES_PASSWORD` | A password you make up, of letters and digits. Once the database exists, changing it here only locks the app out |
   | `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | A name and a password you make up |
   | `ANTHROPIC_API_KEY` | Your key. Without it, only the sample home works |
   | `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` | Your [email service](#sending-email), or the keys of [another way to sign in](#signing-in) |

   Put a value that contains `$` or `#` in single quotes.

3. Start it:

   ```bash
   docker compose up --detach --wait
   ```

If a setting is damaged or half filled in, the app doesn't start, and `docker compose logs web worker` names it. [`/api/health`](#watching-it) says whether people can use it.

**To create the first account,** open the app, choose **Forgot password?** and type your address from `ADMIN_EMAILS`. The email has a link to choose a password. Without an email service, use the button of another service, with an account that has this address. Then [invite people](admin.md#inviting-someone).

**After changing a setting,** run the two `up` commands under [Updates](#updates). `docker compose down` stops everything and keeps the data. **`docker compose --profile backup down --volumes` deletes every account, Fable and picture,** and also the last backup that was made or opened here.

To check that an image was built by this repo, run `gh attestation verify oci://ghcr.io/petzkod5/floorfable:latest --repo petzkod5/floorfable`.

### Your own image

To change the app itself, change the source code you unpacked. Then run `docker build --tag floorfable .` in its top folder, and set `FLOORFABLE_IMAGE=floorfable` in `.env`.

### Your own database or storage

Any Postgres 18 and any storage with an S3 interface work. The worker and the web app have to reach both.

- **Database:** set `DATABASE_URL` to its address and `BUNDLED_POSTGRES=0`. The user has to own the database.
- **Storage:** set `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET` and a key, and `BUNDLED_RUSTFS=0`. For Amazon S3, the endpoint is `https://s3.<region>.amazonaws.com`. The bucket is made if it's missing, and has to be private.

Nothing is moved from one to the other.

### Without Docker

Put the same settings in `.env.local`, with `DATABASE_URL` and the ones that start with `S3_`. Run `npm ci`, `npm run build` and `npm run migrate`. Then keep both `npm start` and `npm run worker` running. The app only accepts connections from its own computer.

## Sending email

Set `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` and `EMAIL_FROM`, such as `Floorfable <no-reply@example.com>`. Any SMTP service works. `SMTP_PORT` is 587 if left empty.

The connection is always encrypted, and the service needs a valid certificate. Port 465 is encrypted from the start; on any other port the service has to offer STARTTLS.

If the service can't be reached, the app tries again for about a minute. The log says why an email wasn't sent.

Without email, nobody can sign up with an address or reset a password.

## Signing in

You can offer Google, GitHub, Apple and [Pocket ID](https://pocket-id.org) too. Each button shows once all of its keys are set. Tell each service to send people back to `<address>/api/auth/callback/google`, ending in `github`, `apple` or `pocket-id` for the others.

- Apple only accepts a public https address.
- The service has to have confirmed the person's email. In Pocket ID, an administrator marks emails as verified.
- Someone who signs in two ways with the same confirmed email gets one account.
- Ten wrong passwords lock an email for 15 minutes. A new password through **Forgot password?** ends that.
- One address gets at most five emails an hour about signing up or a password.
- A sign-in lasts 30 days.

## Connected apps

Claude and other apps connect at `<address>/api/mcp`. This needs no settings, but hosted ones such as claude.ai have to reach your server from the internet: `/api/mcp`, `/api/auth` and `/.well-known`. If your proxy asks for a sign-in of its own, let these paths through.

One address can register at most 20 apps an hour. Everyone who connects through a hosted app shares its addresses.

## Before putting it online

**Only your proxy may reach the app.** Sign-in is limited for each visitor's address, which the app learns from a header. Anyone who gets around the proxy can fake it, so use a Cloudflare Tunnel or a firewall. Then set one of these, or everyone may share one limit and one person can lock out the rest:

- **`VISITOR_ADDRESS_HEADER`** if your proxy puts the address in a header of its own, such as `cf-connecting-ip` for Cloudflare. `TRUSTED_PROXIES` isn't used then.
- **`TRUSTED_PROXIES`** if your proxy adds to `X-Forwarded-For`. It takes the proxy's IP addresses and ranges, separated by commas.

**Switch off whatever adds scripts to pages.** They're blocked. At Cloudflare these are Web Analytics and Rocket Loader.

**Write your own privacy page.** The one at `/privacy` is about floorfable.app: its companies, its times and its address for questions. Change `src/components/privacy`, `src/app/privacy/page.tsx` and the address in `src/components/support.ts`, and [build your own image](#your-own-image). Anyone can open the page, also while sign-in is off.

**Keep the bucket private.** Only the web app and the worker need its key, and the web app asks who may see a picture.

Search engines are asked to list nothing. A shared link shows the same title and picture for every page, so an invite gives nothing away.

To show furniture from stores, run the [furniture catalog](../services/catalog/README.md) and set `CATALOG_API_URL`, `CATALOG_API_TOKEN` and `CATALOG_PICTURES_URL`. Without the last one, the pictures stay empty.

### Designs

**Design with AI** needs the furniture catalog. The worker calls it, so it needs `CATALOG_API_URL` and `CATALOG_API_TOKEN` as well as the web app. Two settings limit what designs may cost:

| Setting | What it does | If left empty |
| --- | --- | --- |
| `DESIGN_MAX_USD` | The most one design may cost, all its questions together | 0.50 |
| `DESIGNS_PER_DAY` | How many designs each person can have in 24 hours | 10 |

Each person can only have one design made at a time. The worker's log prints the price of each.

## Backups

The database and the bucket have the only copy of people's work. Back both up every night, to storage at another company. A backup is encrypted before it leaves your server, and whoever stores it can't read it.

### Set it up

1. Make a **private bucket** at a storage service with an S3 interface, with a key that can only use this bucket. Leave versioning off, or deleted pictures stay there.
2. Make a pair of keys:

   ```bash
   docker compose run --rm back-up scripts/make-backup-keys.ts
   ```

3. Put `BACKUP_PUBLIC_KEY` and the settings that start with `BACKUP_S3_` in `.env`.
4. **Keep these outside the server,** such as in a password manager:
   - `BACKUP_PRIVATE_KEY`. It doesn't belong on the server. **Without it nobody can open a backup, not even you.**
   - your `.env`. A new server needs all of it. With another `BETTER_AUTH_SECRET`, open invites and links in emails stop working.
   - your `docker-compose.yml`, and which version of Floorfable you run

### Every night

Run both commands, for example with cron. People can go on working.

```bash
docker compose run --rm dump && docker compose run --rm back-up
```

- **`dump`** copies the database and lists every picture that a Fable or a reading uses, both as they were at the same moment. Sessions, links from emails and password tries are left out.
- **`back-up`** copies the pictures that aren't in the bucket yet and checks that all of them are there with the right size. Only then does it keep the dump and call the backup good. It has to be done within a day of the dump, because the worker deletes files a day after nothing needs them.

If something is missing, `back-up` says what, ends with an error, and keeps the older backups. Only one backup runs at a time, so one you start during the nightly one is refused.

**If a picture is lost for good,** no backup is good until you say so, because the app's storage may only be broken for a while. Bring the file back into the bucket if you can. Otherwise, put the name that `back-up` printed in this command. The home still opens, without that picture:

```bash
docker compose exec postgres psql --username floorfable --command "UPDATE pictures SET is_lost = true WHERE key = '<name>'"
```

**Backups are kept for 14 days,** and a picture for as long as one of them needs it. So what people delete is gone from the backups about 14 days later. Old ones are only deleted after a new good one, and the newest three always stay.

**[Admin](admin.md#backups) shows when the last good backup was made.** Nothing sends an alert, so look there now and then. After a change to your settings, try a restore on another computer.

### Restore

This needs an **empty** database and an empty bucket, such as on a new server.

1. Put the `docker-compose.yml` and `.env` you kept in a new folder, with the same version of Floorfable or a newer one. Add `BACKUP_PRIVATE_KEY` to `.env`.
2. Start only the database and the storage, and bring everything back:

   ```bash
   docker compose up --detach --wait postgres rustfs &&
   docker compose run --rm fetch-backup &&
   docker compose run --rm restore-dump &&
   docker compose run --rm prepare-restored
   ```

   `fetch-backup` lists the backups and takes the newest, but none from the future, which a wrong clock can make. For another one, add its time: `docker compose run --rm fetch-backup scripts/fetch-backup.ts 2026-01-31T03:00:00.000Z`
3. Take `BACKUP_PRIVATE_KEY` out of `.env` again, and start the rest:

   ```bash
   docker compose up --detach --wait
   ```

**If `restore-dump` says that something already exists,** the database isn't empty, for example because everything was started before. If it has nothing you want to keep, `docker compose --profile backup down --volumes` **deletes the database, the pictures and the opened backup on this server**. Then start again with step 2.

With your own database or storage, leave its name out of the first command, or the whole command if both are yours.

`prepare-restored` names every picture that is missing or damaged, and then ends with an error. The homes still open, without that picture, so you can go on, and later backups leave it out. It also ends what was being read when the backup was made, so nothing is paid for twice: people can try those floors again.

**After a restore:**

- What people did since the backup is lost.
- Everyone has to sign in again, with the password they had when the backup was made. One that was changed since works again in its old form.
- **Accounts that were deleted since the backup are back. Delete them again.** The same goes for blocks, roles and settings that were changed since.
- An invite that was used since works again until it expires.
- Set up the [nightly job](#every-night) again on a new server.

**To only try a restore,** look at the `.env` you copied first. With `DATABASE_URL` or `S3_ENDPOINT` in it, it points at the database and storage that people are using. Take out `DATABASE_URL`, `BUNDLED_POSTGRES`, `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET` and `BUNDLED_RUSTFS`, and don't run `back-up` there.

### Going back to an older version

An older version doesn't start with the database of a newer one. **Going back means restoring the backup from before the update,** so what people did since the update is lost.

1. Look in the bucket for the backup from before the update. Each one is a folder named after its time (UTC), under `backups`, and it's complete if `pictures.json` is in it.
2. Check that this backup can be opened, before anything is deleted. Add `BACKUP_PRIVATE_KEY` to `.env` and run this with its time:

   ```bash
   docker compose run --rm fetch-backup scripts/fetch-backup.ts 2026-01-31T03:00:00.000Z
   ```

   Go on only if it says that it fetched the backup, with all of its pictures.
3. Run `docker compose --profile backup down --volumes`. **This deletes the database, the pictures and the opened backup.** Without `--profile backup`, a copy of the whole database would stay behind.
4. Put back the `docker-compose.yml` and `FLOORFABLE_IMAGE` from before the update, and [restore](#restore) that backup by its time.

## Growing

The file is meant for about 100 people. In December 2026 we tried that with an imitated Claude that takes two minutes for each answer: 100 people uploaded a photo of 48 megapixels at the same moment, and ten more searched 20 detailed pages. Everything arrived, also when a worker was stopped in the middle, and nothing was asked twice.

| | One worker | Two workers | Two workers |
| --- | --- | --- | --- |
| `CLAUDE_CALLS_AT_ONCE` | 20 | 20 | 40 |
| The last home was read after | 17 minutes | 16 minutes | 10 minutes |
| Longest wait of a home | 13 minutes | 12 minutes | 6 minutes |
| Longest wait of a search | 6 minutes | 2 minutes | 2 minutes |

| Memory | Most in use | Limit |
| --- | --- | --- |
| Web app | 294 MiB | 1 GiB |
| Each worker | 683 MiB | 1.5 GiB |
| Postgres | 141 MiB | 1 GiB |
| RustFS | 1,440 MiB, mostly files it keeps at hand | 2 GiB |

That was on a fast desktop computer (Ryzen 9 9950X3D, Windows 10, Docker Desktop), so a small server takes longer. **While all of them uploaded at once, for about six seconds, a new visitor waited up to 5 seconds for the sign-in page.** Otherwise it took a fraction of a second.

**The real Claude is faster than that.** It took [11 to 42 seconds for each floor](evaluation.md#how-long-it-takes) of eight plans, not two minutes. So expect shorter waits than in the table, but we haven't tried 100 people with the real Claude.

**Disk space:** a furnished home of three floors took 7 KB in the database and 180 KB of pictures, when its plans were clean drawings. The photos were kept at about 0.5 MB each. The most is about 4 MB for each floor.

### How many questions at once

`CLAUDE_CALLS_AT_ONCE` counts for all workers together, and is 20 if left empty. If it's more than your Anthropic account allows, readings fail and people have to try again. If it's too low, they only wait longer.

Anthropic doesn't publish a limit on how many questions are under way, but on how many tokens go in and out each minute, for each model.

1. Look up **output tokens per minute** for Claude Sonnet under [Rate limits](https://platform.claude.com/spending/rate-limits).
2. Have several detailed plans read at the same time, and look at the output tokens per minute under [Usage](https://platform.claude.com/spending/api-usage). Divide them by the number of plans. That's what one question uses. We measured about 9,000.
3. Divide the limit by that, and take half of it. The rest is for busy minutes, and for whatever else uses your account. With a limit of 400,000, that makes about 20.

Do the same with input tokens, and take the smaller number. Anthropic also limits [how fast the use may grow](https://platform.claude.com/docs/en/api/rate-limits), so raise the setting in steps. If `docker compose logs worker` shows tasks that failed with `busy`, lower it.

After a change, run the two `up` commands under [Updates](#updates). Every worker needs the same number.

### When to add something

| Step | When | How |
| --- | --- | --- |
| **More questions at once** | Homes regularly wait more than 5 minutes, and your Anthropic account allows more | Raise `CLAUDE_CALLS_AT_ONCE`. One worker managed 40 |
| **Another worker** | Homes still wait that long, or many people search long PDFs. A worker has room for about five searches of 20 detailed pages, and takes fewer homes meanwhile | Add `--scale worker=2` to every `docker compose up` that starts the worker. It may use another 1.5 GB of memory. The limits hold for all workers together |
| **A second web app** | The web app keeps one processor busy, or updates may no longer interrupt anyone | Run it on another port or server with the same settings, behind a proxy that shares out the visitors. We haven't tried this |
| **A connection pooler** | All connections together come near the limit of Postgres, which is 100. A web app can open up to 40 and a worker 10, so that's before the third web app. With 100 people and two workers, 35 were open | See below |
| **Managed Postgres and storage** | One server is no longer enough, or everything may no longer depend on it | Stop the app, copy the database and the bucket, then [change the settings](#your-own-database-or-storage) |

The worker's log says for every floor how long it waited.

**With PgBouncer,** set `DATABASE_URL` to its address. We tried version 1.26 with `pool_mode = transaction`. It refuses the app until this is in its settings:

```ini
ignore_startup_parameters = extra_float_digits,statement_timeout,lock_timeout,idle_in_transaction_session_timeout
```

The app's time limits then have to be set in Postgres itself, or a stuck query holds its connection for good:

```sql
ALTER ROLE floorfable SET statement_timeout = '30s';
ALTER ROLE floorfable SET lock_timeout = '15s';
ALTER ROLE floorfable SET idle_in_transaction_session_timeout = '10s';
```

Run backups and restores with the address of Postgres itself, because they hold on to one connection.

## When something goes wrong

- **Readings:** people only see that plans can't be read. `docker compose logs worker` says why, such as a refused key or a spent budget, and what to change. If Claude is often busy, set `CLAUDE_CALLS_AT_ONCE` lower than 20.
- **Pictures:** if the storage can't be reached, Fables still open and are saved. Only uploads and plan pictures have to wait.
- **The database:** if it can't be written or its disk is full, nothing can be saved, and the worker takes no new plan, so none is paid for in vain.
- **Crashes:** the crash page shows a code and asks people to write to support@floorfable.app. For an error on the server, the code starts with the `digest` in the log.

### Watching it

Have `/api/health` asked every minute or so. It answers 200 while people can sign in, open their homes and save, and 503 while they can't. It names the `database` and the `settings` that admins change, and also the `storage` and the `worker`, which can be `away` without a 503. The log says why, once when something breaks and once when it's over, but only while somebody asks.

Whatever restarts containers by itself, such as a liveness probe in Kubernetes or an auto-healer, should ask `/api/alive` instead: a restart mends an app that is stuck, but doesn't bring a database back.

## Updates

1. [Back up](#every-night), and wait until it says that the backup is good. It's the only way [back to this version](#going-back-to-an-older-version).
2. Download the [new release](https://github.com/petzkod5/floorfable/releases/latest) as you did [the first time](#run-it-with-docker). Replace your `docker-compose.yml` with the one in it, and look for new settings in its `.env.example`.
3. Run these, in this order:

   ```bash
   docker compose pull
   docker compose up --detach --wait web
   docker compose up --detach
   ```

**The app is away for a few seconds,** or for as long as the database takes to be brought up to date. Open tabs save again by themselves.

**The last command can take up to 16 minutes,** because the old worker first finishes the plans it's reading. People can use the app meanwhile, but new plans wait. Without the command before it, the app would be away all that time too.

If you [built the image yourself](#your-own-image), build it again from the new source code instead of `docker compose pull`.

Only the newest version gets [security fixes](../SECURITY.md).

**From 0.1.0 or 0.2.0,** nothing is taken over. Those versions kept accounts and Fables in SQLite, in a `.data` folder or in the volume, and newer ones don't read them. Changing only the image isn't enough: stop the old container and start with [Run it with Docker](#run-it-with-docker).

**If you ran unreleased code from between 0.2.0 and 0.3.0,** a database from before pictures moved to RustFS loses its Fables when it's brought up to date, because their pictures were in the database. Accounts, invites and settings stay.
