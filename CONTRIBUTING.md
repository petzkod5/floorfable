# Contributing

The rules for code, tests and pull requests are in [AGENTS.md](AGENTS.md), for people too. Report security problems [in private](SECURITY.md).

## Setup

Start with [Run it](README.md#run-it) in the README. Then:

- **To read plans,** run `ant auth login` with the [ant CLI](https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart) instead of using a key, if you like. You pay for each reading either way.
- **To try signing up,** send an invite from **Admin** and open its link in a private window. Emails show in the terminal unless you set up an email service.

`npm run dev` starts Postgres and RustFS in Docker, on ports 15432 and 15433 of your own computer. All checkouts share these containers, but each has its own database and bucket. They keep running when you stop the app.

It also starts a worker, which reads the plans, and a new one when you change the code. Ctrl+C lets it finish a plan, because that's already paid for. Press it again to stop at once.

- **To remove them,** run `docker compose --file docker-compose.dev.yml down`. With `--volumes`, that deletes the data of every checkout.
- **If the database is newer than your branch,** start over by deleting it, with the name from the message: `docker exec floorfable-dev-postgres-1 dropdb --username floorfable --force <name>`.

## Checks

```bash
npm ci --prefix services/catalog --ignore-scripts   # once, for lint
npm test                # needs no key and no Docker, and costs nothing
npm run lint
npm run lint:fix        # fixes what it can
npm run typecheck
npm run build
```

Every pull request has to pass them. CI also builds the image, starts `docker-compose.yml` and reads a plan with an imitated Claude (`scripts/try-compose`). **When you change what is stored, sent, logged or deleted,** change the text of the privacy page too, in `src/components/privacy`, and the date in `src/app/privacy/page.tsx`.

**After a change to the queue, uploads or memory,** try it with 100 people at once. It costs nothing, and takes about 20 minutes. Write `.env` as the job `container` in `.github/workflows/ci.yml` does, and add `VISITOR_ADDRESS_HEADER=x-visitor`. **`COMPOSE_PROJECT_NAME` keeps your own data out of it.** Each try needs a new start:

```bash
docker build --tag floorfable .
export COMPOSE_PROJECT_NAME=try-load
export COMPOSE_FILE=docker-compose.yml:scripts/try-compose/docker-compose.yml   # with ; on Windows
docker compose up --detach --wait
node --env-file=.env scripts/try-load/run.ts   # --homes 100 --searches 10 --seconds 120
docker compose down --volumes
```

`docker stats` shows the memory. The pictures are made once and kept in `.cache/load`.

**After a change to how furniture is drawn or loaded,** measure a home with many store products. Take a production build with a [furniture catalog](services/catalog/README.md) and the settings for an imitated sign-in: `POCKET_ID_URL=http://localhost:4010`, any `POCKET_ID_CLIENT_ID` and `POCKET_ID_CLIENT_SECRET`, and `VISITOR_ADDRESS_HEADER=x-visitor`. Use a database of its own, because it makes accounts and homes:

```bash
npm run build && npm start   # with the settings in .env.local
node --env-file=.env.local scripts/measure-home/run.ts --products ids.json --chrome <Chrome's program> --out <folder>
# --cabinets 40 instead of --products, for 0 to 40 kitchen cabinets
# --runs 5 --settle 45 --seconds 14 --block '*/some/path/*'
```

`ids.json` is a list of product ids. It draws at 1920 by 1080 as fast as the card can, standing in the home and from above, on **Low** and **High**, and counts every byte of a first visit. `--block` leaves out matching addresses, for the same home without them. With at least one cabinet, it also moves one on a walk and says how long the light in the rooms takes. Close whatever else uses the graphics card.

After changing how plans are read, [measure it](docs/evaluation.md#measuring-it), which costs a few cents.

## Making files again

- **Furniture, sky data and photo denoiser:** see `SOURCES.md` in each folder of `public`. After a new sky, copy the checksums the script prints to `src/lib/sky-data.ts`.
- **The picture for shared links:** open the sample in a window of 1800 by 630 pixels at a pixel ratio of 1, with **Quality** on **High**. Go upstairs and switch on **Real sunlight**: New York, June 21, 2026, 6:00 PM, the top of the plan facing north. Zoom in two steps, take a photo, download it and run `node scripts/make-link-pictures.ts <file>`.

## Releases

A pull request is squashed into one commit with its title, so the title has to be a [conventional commit](https://www.conventionalcommits.org). [release-please](https://github.com/googleapis/release-please) collects these commits in a pull request with the next version and its changelog.

1. Choose **Approve workflows to run** on that pull request. GitHub holds its checks back because a bot opened it.
2. Merge it. This tags the release and publishes the image.
3. If publishing fails, open the run under **Actions** and choose **Re-run failed jobs**.

Until 1.0, `feat` and breaking changes raise the middle number, and `fix` and `perf` the last one. Other types don't make a release by themselves.
