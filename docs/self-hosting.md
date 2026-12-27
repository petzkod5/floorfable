# Self-hosting

**Don't put this version on the internet for people you don't trust.** [Invites](admin.md) decide who gets in, but there's no limit on how many plans each person can have read, so one of them could spend all your Anthropic credit. Set a monthly [spend limit](https://platform.claude.com/spending/spend-limits) before you let anyone in.

You need:

- [Docker](https://docs.docker.com/get-started/get-docker/) in a current version, and up to 5.5 GB of memory for it
- an [email service](#sending-email) or [another way to sign in](#signing-in), or nobody can create an account
- a [key for Claude](https://platform.claude.com/keys/api-keys)

<a id="settings"></a>

## Run it with Docker

One file, `docker-compose.yml`, starts everything: the web app, the worker that reads plans, a database (Postgres) and storage for pictures (RustFS). Only the web app can be reached, and only from the same computer.

**This needs a version after 0.2.0.** Until it's released, clone this repo, run `docker build --tag floorfable .` in it and set `FLOORFABLE_IMAGE=floorfable` below.

1. Put `docker-compose.yml` and `.env.example` from the [newest release](https://github.com/petzkod5/floorfable/releases/latest) in a folder of their own.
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

**After changing a setting,** run the two `up` commands under [Updates](#updates). `docker compose down` stops everything and keeps the data. **With `--volumes` it deletes every account, Fable and picture.**

To check that an image was built by this repo, run `gh attestation verify oci://ghcr.io/petzkod5/floorfable:latest --repo petzkod5/floorfable`.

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

## Before putting it online

**Only your proxy may reach the app.** Sign-in is limited for each visitor's address, which the app learns from a header. Anyone who gets around the proxy can fake it, so use a Cloudflare Tunnel or a firewall. Then set one of these, or everyone may share one limit and one person can lock out the rest:

- **`VISITOR_ADDRESS_HEADER`** if your proxy puts the address in a header of its own, such as `cf-connecting-ip` for Cloudflare. `TRUSTED_PROXIES` isn't used then.
- **`TRUSTED_PROXIES`** if your proxy adds to `X-Forwarded-For`. It takes the proxy's IP addresses and ranges, separated by commas.

**Switch off whatever adds scripts to pages.** They're blocked. At Cloudflare these are Web Analytics and Rocket Loader.

**Write your own privacy page.** The one at `/privacy` is about floorfable.app: its companies, its times and its address for questions. Change `src/components/privacy`, `src/app/privacy/page.tsx` and the address in `src/components/support.ts`, and [build your own image](#run-it-with-docker). Anyone can open the page, also while sign-in is off.

**Keep the bucket private.** Only the web app and the worker need its key, and the web app asks who may see a picture.

Search engines are asked to list nothing. A shared link shows the same title and picture for every page, so an invite gives nothing away.

To show furniture from stores, run the [furniture catalog](../services/catalog/README.md) and set `CATALOG_API_URL`, `CATALOG_API_TOKEN` and `CATALOG_PICTURES_URL`. Without the last one, the pictures stay empty.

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

**If `restore-dump` says that something already exists,** the database isn't empty, for example because everything was started before. If it has nothing you want to keep, `docker compose down --volumes` **deletes the database and the pictures of this server**. Then start again with step 2.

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
3. Run `docker compose down --volumes`. **This deletes the database and the pictures.**
4. Put back the `docker-compose.yml` and `FLOORFABLE_IMAGE` from before the update, and [restore](#restore) that backup by its time.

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
2. Replace `docker-compose.yml` with the one from the new release, and look for new settings in its `.env.example`.
3. Run these, in this order:

   ```bash
   docker compose pull
   docker compose up --detach --wait web
   docker compose up --detach
   ```

**The app is away for a few seconds,** or for as long as the database takes to be brought up to date. Open tabs save again by themselves.

**The last command can take up to 16 minutes,** because the old worker first finishes the plans it's reading. People can use the app meanwhile, but new plans wait. Without the command before it, the app would be away all that time too.

If you built the image yourself, build it again instead of `docker compose pull`.

Only the newest version gets [security fixes](../SECURITY.md).

**From 0.1.0 or 0.2.0,** nothing is taken over. Those versions kept accounts and Fables in SQLite, in a `.data` folder or in the volume, and this one doesn't read them.

**A database from before pictures moved to RustFS loses its Fables** when it's brought up to date, because their pictures were in the database. Accounts, invites and settings stay.
