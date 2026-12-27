# Self-hosting

**Don't put this version on the internet for people you don't trust.** [Invites](admin.md) decide who gets in, but only [designs](#designs) have a limit per person. There's none on how many plans each can have read, so one of them could spend all your Anthropic credit. Set a monthly [spend limit](https://platform.claude.com/spending/spend-limits) before you let anyone in.

You need:

- a database of Postgres 18
- private storage for pictures with an S3 interface, such as RustFS
- an [email service](#sending-email) or [another way to sign in](#signing-in), or nobody can create an account
- a [key for Claude](https://platform.claude.com/keys/api-keys)

## Settings

Copy `.env.example` to `.env.docker` and fill it in. That file explains every setting. Never commit your copy. For the containers below, use:

| Setting | Value |
| --- | --- |
| `DATABASE_URL` | `postgres://floorfable:<password>@floorfable-postgres:5432/floorfable` |
| `S3_ENDPOINT` | `http://floorfable-rustfs:9000` |
| `S3_BUCKET` | `floorfable` |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | A key you make up |
| `BETTER_AUTH_URL` | The address people open. It must be https, except `http://localhost:3000` on your own computer |
| `BETTER_AUTH_SECRET` | At least 32 random characters. Changing it signs everyone out and ends every invite |
| `ADMIN_EMAILS` | Your own address, or nobody can open **Admin** |

Leave `ANTHROPIC_API_KEY` empty there: only the worker needs it, and gets it below. The app checks its settings when it starts. If one is damaged or half filled in, it stops, and its log names the setting.

## Run it with Docker

Each release has an image for Intel and ARM. **These steps need a version after 0.2.0.** Until it's released, run `docker build --tag floorfable .` and write `floorfable` in place of `ghcr.io/petzkod5/floorfable:latest`.

```bash
docker network create floorfable
docker run --detach --name floorfable-postgres --network floorfable \
  --env POSTGRES_USER=floorfable --env POSTGRES_PASSWORD=<password> \
  --volume floorfable-postgres:/var/lib/postgresql postgres:18
docker run --detach --name floorfable-rustfs --network floorfable \
  --env RUSTFS_VOLUMES=/data --env RUSTFS_ADDRESS=0.0.0.0:9000 --env RUSTFS_CONSOLE_ENABLE=false \
  --env RUSTFS_ACCESS_KEY=<key id> --env RUSTFS_SECRET_KEY=<secret key> \
  --volume floorfable-rustfs:/data rustfs/rustfs:1.1.0
until docker exec floorfable-postgres pg_isready --host 127.0.0.1 --username floorfable; do sleep 1; done
docker run --rm --network floorfable --env-file .env.docker \
  ghcr.io/petzkod5/floorfable:latest scripts/migrate.ts
docker run --detach --name floorfable --network floorfable --publish 127.0.0.1:3000:3000 \
  --env-file .env.docker ghcr.io/petzkod5/floorfable:latest
docker run --detach --name floorfable-worker --network floorfable --no-healthcheck --stop-timeout 960 \
  --env-file .env.docker --env ANTHROPIC_API_KEY=<key> ghcr.io/petzkod5/floorfable:latest scripts/worker.ts
```

**The last container is the worker, which reads the plans.** You can start several. Without one, everything else works, and people read that readings are paused.

`scripts/migrate.ts` prepares the database and makes the bucket. The app doesn't start on a database that is older or newer than itself. [`/api/health`](#watching-it) says whether people can use it.

**To create the first account,** open the app, choose **Forgot password?** and type your address from `ADMIN_EMAILS`. The email has a link to choose a password. Without an email service, use the button of another service, with an account that has this address. Then [invite people](admin.md#inviting-someone).

To check that an image was built by this repo, run `gh attestation verify oci://ghcr.io/petzkod5/floorfable:latest --repo petzkod5/floorfable`.

**Without Docker,** put the same settings in `.env.local`, then run `npm ci`, `npm run build`, `npm run migrate` and `npm start`, and `npm run worker` beside it. The app then only accepts connections from its own computer.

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

**Keep the bucket private.** Only the app needs its key, and it asks who may see a picture.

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

These have the only copy of people's work:

1. **The database,** with accounts, Fables and Claude's answers. Back it up first.
2. **The bucket,** with the pictures of their plans.
3. **`.env.docker`,** somewhere safe and apart from the others, because it holds every key.

The app and the worker keep nothing in their containers. The app deletes nothing from the bucket yet, not even for a deleted account.

## When something goes wrong

- **Readings:** people only see that plans can't be read. The worker's log says why, such as a refused key or a spent budget, and what to change. If Claude is often busy, set `CLAUDE_CALLS_AT_ONCE` lower than 20.
- **Pictures:** if the storage can't be reached, Fables still open and are saved. Only uploads and plan pictures have to wait.
- **The database:** if it can't be written or its disk is full, nothing can be saved, and the worker takes no new plan, so none is paid for in vain.
- **Crashes:** the crash page shows a code and asks people to write to support@floorfable.app. For an error on the server, the code starts with the `digest` in the log.

### Watching it

Have `/api/health` asked every minute or so. It answers 200 while people can sign in, open their homes and save, and 503 while they can't. It names the `database` and the `settings` that admins change, and also the `storage` and the `worker`, which can be `away` without a 503. The log says why, once when something breaks and once when it's over, but only while somebody asks.

Whatever restarts containers by itself, such as a liveness probe in Kubernetes or an auto-healer, should ask `/api/alive` instead: a restart mends an app that is stuck, but doesn't bring a database back.

## Updates

1. Back up.
2. Run `docker stop floorfable-worker`. It finishes what it's reading, which can take 16 minutes. If it's killed instead, those readings show as interrupted.
3. Run `docker rm --force floorfable floorfable-worker`. The volumes stay.
4. Pull the new image, then run the last three commands above again.

Only the newest version gets [security fixes](../SECURITY.md).

**From 0.1.0 or 0.2.0,** nothing is taken over. Those versions kept accounts and Fables in SQLite, in a `.data` folder or in the volume, and this one doesn't read them.

**A database from before pictures moved to RustFS loses its Fables** when it's brought up to date, because their pictures were in the database. Accounts, invites and settings stay.
