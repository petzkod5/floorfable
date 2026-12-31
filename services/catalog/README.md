# Furniture catalog service

Reads furniture stores in the background, copies their pictures, and publishes the products that are complete enough to put in a room. The app asks it for furniture over HTTP. Nobody waits for a store: the API only reads what is already published.

It is a service of its own, with its own `package.json`, build, settings and container. It shares nothing with the Next.js app except the [contract](#the-contract).

```text
stores ──► catalog-worker ──► PostgreSQL ──► catalog-api ──► the app
              │  candidates, then the publication gate         ▲
              └──► RustFS / any S3 store ── our copies of pictures
```

- **`catalog-worker`** reads stores, mirrors pictures and publishes products and picked 3D models. Run as many as you like: a lease in the database gives each store to one worker at a time.
- **`catalog-api`** only reads (and can leave the workers a note to refresh a store), unless [3D models](#3d-models) are switched on. It keeps no state, so run as many as you like.

## Run it

With Docker:

```bash
cd services/catalog
cp .env.example .env          # then change the passwords and the token
docker compose up --build --detach --wait
CATALOG_API_TOKEN=$(grep '^CATALOG_API_TOKEN=' .env | cut -d= -f2-)
curl -H "Authorization: Bearer $CATALOG_API_TOKEN" 'http://127.0.0.1:4100/v1/products?category=sofa'
```

Without, given a PostgreSQL and an S3 store (Node 22.18 or later):

```bash
npm ci && npm run build
npm run migrate               # needs DATABASE_URL
npm run start:worker
npm run start:api
npm run scrape -- --source medley     # one store, once
```

## What gets published

A scraped product is a **candidate**. It becomes **published**, and visible to the app, only when it has all of:

1. at least one picture that we downloaded, checked and stored ourselves,
2. a description,
3. a category,
4. at least one option with a known width, depth **and** height.

Until then it is **staged**, with the reasons kept, and no endpoint returns it. `GET /v1/sources` counts what each store's staged products lack, which is the first place to look when a store seems empty.

When a store stops selling something it is **archived**: gone from every listing, but still there by id with its pictures and sizes, marked `delisted`. Dropped options stay on their product the same way, marked `discontinued`. Nothing that was ever published is deleted, so saved homes keep their furniture.

**Rugs** have to state a thickness like everything else, and most stores don't. Set `CATALOG_RUG_HEIGHT_CM` (1 is sensible) to publish them with a stand-in, marked `heightIsNominal`. It is off until someone decides that is what we want.

**Pictures** are only copied from stores with `"imageRightsConfirmed": true` in [`sources.json`](./sources.json), and none has it yet. `robots.txt` says nothing about keeping copies: check the store's terms, or use an affiliate feed, before setting it. For development, `CATALOG_MIRROR_UNCONFIRMED=true` skips the check.

## 3D models

This is being built in steps. So far there is a queue, a [worker that makes models](./making-models.md) on your own computer, a private place for results, a page in Admin to choose between them, and public addresses for what was picked. The app doesn't show models yet.

Set `CATALOG_MODEL_TOKEN` on the API to switch it on. The API then needs the `S3_` settings too. A worker on another computer sends that token, and only ever connects outwards. It opens nothing but the job routes, and the app's token doesn't open those.

1. `POST /v1/models/queue` lines products up: `{"products":["medley:1"]}` for products placed in a home, which go first, or `{"category":"sofa"}`, `{"source":"medley"}` or both. There is one job for each product and picture, however often it is asked for. [Which photo](#which-photo-a-model-is-made-from) that is, the catalog decides.
2. `POST /v1/models/jobs/claim` gives a worker jobs for 15 minutes, with the picture's address, the sizes and the `triedSeeds`, which it mustn't use again. `/v1/models/jobs/:id/renew` keeps one for longer.
3. `/v1/models/jobs/:id/drafts` takes one generator's result as a form: `details`, a `shape` (`.glb` without pictures) and its `texture` (`.webp`, at most 1024 pixels a side), at most 2 MB together. Without files, `details` has to name the problems.
4. `/v1/models/jobs/:id/finish` ends the job. `/v1/models/jobs/:id/fail` gives it up with a reason, and `/v1/models/jobs/:id/release` gives it back without using up a try.

A job gets three tries, with longer waits after each reported failure. A worker that dies uses one up. Then it is `failed`, with the reason in `model_jobs.error`.

**Rugs** get no 3D model, because the generators lose their pattern. Asking for one queues nothing, and the app draws its own rug instead. Jobs and picks from before that rule keep the reason in `model_jobs.error` and `model_reviews.refusal`.

**Choosing.** A person approves every model, in Admin under **3D models**. These routes take the app's token, never the worker's:

- `GET /v1/models/reviews` lists what waits for a choice and what failed, placed products first, 50 of each. Products whose photo for models changed, that were archived or lost their store's rights are left out.
- `GET /v1/models/drafts/:id/shape` and `/texture` give a draft's files.
- `POST /v1/models/reviews/:job` saves the choice: `picked` with the draft, its quarter turns and, if it has clear glass, which triangles that is (`glass`), `neither`, or `again`, which is the only one for a job that failed. The first choice counts, and any other gets a `409`.

**Publishing.** Every few seconds, `catalog-worker` looks for picks that aren't published. It turns the shape as the admin did, writes what was marked as glass as a second part with a see-through material, checks it once more, and copies both files to `models/<store>/` under a name made from their content, so they can be cached for good. Only then does the product get its new model, so a crash on the way changes nothing, and the pick is tried again. If the bucket or the database can't be reached, it waits longer after each try, at most an hour.

The last check wants a whole glTF 2.0 file of at most 20,000 triangles and a texture of at most 1024 pixels a side, at most 2 MB together. The model has to stand on the floor, centred, and be within 2% of the size of one of the product's options. Which side is the front can't be checked: that is what the admin's turn is for. A pick that fails isn't published. It shows up under **Failed** in Admin with the reason, and can be made again there.

A product keeps its model until another one is picked and published, also when its picture changes, when it is delisted, and after a later **Neither**.

`model_reviews` keeps the choice, when it was made and the id of the admin's account. **Try again** adds a job with the next `round`, so the results before it stay on record.

**Rights.** Jobs of a store wait until it has both `imageRightsConfirmed` and `modelRightsConfirmed`. Taking either back also refuses results that are under way. For development, `CATALOG_MODEL_UNCONFIRMED=true` on the catalog worker skips the second.

**Taking models back.** If a store refuses, one command removes all its published models:

```bash
npm run take-back-models -- --source medley
docker compose run --rm worker node dist/take-back-models-main.js --source medley     # with Docker
```

It deletes the public files, puts the products back to `none`, and keeps new models of that store from being made or published, whatever `sources.json` says. Set `modelRightsConfirmed` to `false` there too. If it stops halfway, run it again. The API may name the old addresses until its remembered answers run out (`CATALOG_CACHE_SECONDS`), and a browser or CDN that has a file may keep it, so clear the CDN yourself. Results in `drafts/` stay, but nobody can open them.

With `--undo` as well, the store may have models again once the worker has restarted. What was picked before is then published again.

**In the bucket,** drafts are under `drafts/` and published models under `models/`. With `S3_MANAGE_BUCKET`, the worker lets everyone read `images/` and `models/` when it starts, and nothing else. If you manage the bucket yourself, do the same and keep `drafts/` private. `take-back-models` also needs to list and delete files.

### Which photo a model is made from

Only one that shows just the product. When a picture is stored, the catalog looks at its edges and notes its `backdrop`:

| `backdrop` | |
| --- | --- |
| `plain` | One colour all around, and something stands out in the middle. |
| `empty-room` | Nothing touches the edge: the colour changes only slowly along the top and the bottom, and on the sides at most a wall meets a floor. |
| `other` | Everything else: furnished rooms, close-ups, fabrics. |

The first `plain` photo is used, or else the first `empty-room` one that no other product has too. Once work on a photo has begun, it stays the choice as long as it fits, so another order in the store changes nothing.

A product without such a photo isn't made. It is listed under **Failed** in Admin with that reason, and its `model` says `failed`. If the store adds a photo that fits, it goes back in the queue by itself. **Try again** can't help before then.

A job that nobody has started moves to the photo that is chosen now. Once a model was picked, the product isn't queued again while the store still shows the photo it was made from, whatever the catalog would choose today. Several products in front of a plain backdrop aren't noticed, so look for extra furniture when choosing.

After an update from a version without this check, the worker judges the stored pictures from the bucket. Until it's done, products may be missing from the queue and from Admin for a while. Models made from a photo that doesn't fit, and not yet judged, are left out for good. Ask for those products again.

## Sizes

One convention everywhere: **width** is left to right seen from the front, **depth** is front to back, **height** is overall. For things you lie on (beds, mattresses, chaises) the width is the narrow side and the depth is head to foot, however the store wrote it.

The service works in centimetres. Each option also carries `sceneSize` in metres, `x` = width, `y` = height, `z` = depth, which is what the app's 3D scene uses.

Sizes belong to an **option**, not a product: a sofa at 72″ and 88″ is two different objects. They come from, in order: markup for that option, the option's own name (`Sofa 88"`, `5' x 8'`), text about that option, then text that holds for all options. The reader ([`src/dimensions`](./src/dimensions)) would rather say nothing than guess:

- On a product page it only reads the description, the parts marked as dimensions, and what is under a "Dimensions" heading. Styles, other products and shared questions are left out.
- It skips parts (seat, arm, drawer, box, chaise, base, headboard), and gives nothing when mentions disagree. A bed that only lists the heights of its base and headboard has no height, and isn't published. A product that is itself a base keeps its size.
- An extendable table counts at its closed size, and only when the store says which size is the extended one.
- An adjustable height given in markup counts at its tallest, or at its lowest if the tallest is over 250 cm. A range in text gives no height.
- A size in inches and centimetres side by side counts once. A unit written only at the end holds for the whole size.
- The depth of a round table is also its width (`round-table.ts`), but only when the title or text calls the table round and no width is given.
- `PARSER_VERSION` goes up when the reader changes. Sizes from an older version are read again, and corrected or withdrawn.

Expect gaps. Stores word sizes in endless ways, some only in a PDF or a picture, and Maiden Home refuses bots on its product pages, which we respect.

## The API

For our own servers only. Without a token it listens on `127.0.0.1` and refuses browsers. Anything else needs `CATALOG_API_TOKEN`. The full description is in [`openapi.json`](./openapi.json).

| `GET /v1/products` | |
| --- | --- |
| `category`, `group`, `room`, `source` | Comma-separated. Rooms are the kinds a floor plan has, such as `kitchen`. |
| `mounting` | How it is put up: `floor`, `tabletop`, `wall`, `ceiling` or `unknown`, comma-separated. |
| `q` | Full-text search over title, brand, category (with synonyms: "couch" finds sofas) and description. |
| `minPrice`, `maxPrice`, `currency` | In the main unit, such as dollars. Not converted. |
| `maxWidth`, `maxDepth`, `maxHeight` | In centimetres. |
| `inStock` | `true` or `false`. |
| `sort` | `newest` (default), `relevance` (default with `q`), `price_asc`, `price_desc`, `name`. |
| `limit`, `offset` | 1 to 100 (default 24), and where to start. |

Size, price, currency and stock are judged **on the same option**: `inStock=true&maxPrice=4000` never returns a sofa whose only option under $4,000 is sold out. `matchingVariantIds` says which options qualified. Unknown or empty options are refused with a `400`.

- `GET /v1/products/:id`: anything ever published, including delisted products.
- `GET /v1/categories`: every category with its count.
- `GET /v1/sources`: each store's last run, next run and coverage.
- `POST /v1/refresh`: ask the workers to read `{"source":"medley"}`, or everything, soon.
- `GET /health/live`, `/health/ready`, `/health/ingestion`: is it running, can it reach the database, and has every store been read lately. The last is for alerts, not for restarting containers.

**Freshness.** Each copy of the API remembers answers for `CATALOG_CACHE_SECONDS` (120, at most 300), then asks the database again. Answers carry an `ETag`, an `Age` and `Cache-Control: max-age=120, stale-while-revalidate=300`.

### The contract

[`contract.ts`](./src/contract.ts) describes every answer once, with Zod. `openapi.json` is generated from it (`npm run openapi`, then `npm run lint:fix` in the root of the repo to format it), and the app's client in `src/server/catalog/client.ts` checks answers with it.

Each option has a `model` with a `status`:

| Status | |
| --- | --- |
| `none` | Nobody asked for one, it's a rug, an admin chose **Neither**, or the store doesn't allow it. |
| `queued` | It is being made, waits for a choice, or is about to be published. |
| `failed` | It couldn't be made, no photo shows only the product, or the picked one failed the last check. |
| `ready` | With `shapeUrl`, `textureUrl` and `scale`. |

All options of a product share its two files. Multiply the shape by the option's `scale` to give it that option's `sceneSize`, also if its proportions differ by more than 15%. Catalogs from before 3D models leave `model` out.

## Reading stores safely

- **Manners.** Says who it is, obeys `robots.txt` (a 401 or 403 for it means stay out, and we ask again after an hour), waits `CATALOG_REQUEST_DELAY_MS` between requests to a store, and backs off when asked. After five refusals in a row it leaves the store alone until the next run.
- **Nothing disappears by accident.** Products are archived only after a reading that saw everything the store lists. Errors, refusals, missing sitemaps and page limits don't count. If more than half a store's products vanish at once, three complete readings in a row have to agree before it is believed.
- **Leases.** A worker renews its lease while it reads, and every write checks it. If a worker dies, the lease runs out and another takes over; if it was only slow, its late writes are refused.
- **Untrusted input.** Only public internet addresses are contacted, checked again at connection time and on every redirect. Downloads stop at a size limit whatever their headers say. Pictures are identified by content and re-encoded.

## Adding a store

Add it to [`sources.json`](./sources.json). `shopify` stores are read through `/products.json`; `sitemap` stores through their sitemap and schema.org markup. Try it with `npm run scrape -- --source <id>`, then look at its coverage. Taking a store out, or setting `"enabled": false`, archives its products.

| Setting | |
| --- | --- |
| `id`, `name`, `type`, `baseUrl` | Required. The id is lower-case letters, numbers and dashes. |
| `enabled` | `false` stops reading the store and archives its products. Homes that use them still open. |
| `imageRightsConfirmed` | Someone has checked that we may keep copies of this store's pictures. Off by default. |
| `modelRightsConfirmed` | Someone has checked that we may make 3D models from this store's pictures. Off by default. |
| `currency` | For prices that don't say. `USD` by default. |
| `defaultUnit` | For sizes that don't say: `in` (default) or `cm`. |
| `detailPages` | Open products' own pages for sizes the listing lacks. Slower: one request per product. |
| `maxDetailPages` | The most of those pages per run (150), so a big store fills in over several runs. |
| `sitemaps` | `sitemap` stores only. `/sitemap.xml` by default. |
| `productUrlPattern` | `sitemap` stores only: a regular expression that product addresses match. `/products?/` by default. |
| `maxPages` | `sitemap` stores only: the most product pages to read in a run (2000). |

## Developing

```bash
npm test             # starts its own PostgreSQL; needs neither Docker nor the network
npm run typecheck
```

Set `TEST_DATABASE_URL` to use another PostgreSQL. One test needs a real S3 store and is skipped without it: set `S3_TEST_ENDPOINT`, `S3_TEST_ACCESS_KEY` and `S3_TEST_SECRET_KEY`.

`test/fixtures` holds real listings and pages from every store. A page is saved as JSON with its HTML in `html`. Database changes go in a new migration in [`src/migrations`](./src/migrations); never edit one that has been released.

The code follows the repo's rules: run `npm run lint` in the root, after `npm ci` in both places, because some rules need the types of this service's packages. The reasons behind it are in the [design notes](../../docs/design-notes.md#the-furniture-catalog).

Settings are listed in [`.env.example`](./.env.example).
