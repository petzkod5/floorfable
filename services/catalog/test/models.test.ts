import { beforeEach, expect, it } from "vitest";

import { judgeNextStored } from "../src/images/judge-stored.ts";
import { syncSources } from "../src/ingest/sync-sources.ts";
import { itemAt } from "../src/item-at.ts";
import { claimedSchema } from "../src/model-contract.ts";
import type { Claimed } from "../src/model-contract.ts";
import { ONLY_OTHER_PICTURES } from "../src/models/model-picture.ts";
import { reviewsSchema } from "../src/review-contract.ts";
import type { Reviews } from "../src/review-contract.ts";
import type { Answer, Ask } from "./support/ask.ts";
import { makeRaw, makeSource } from "./support/make.ts";
import { makeGlb, makeTexture } from "./support/model-files.ts";
import { drawPhoto, FLOOR, photoOfRoom, PRODUCT } from "./support/picture.ts";
import { createWorld } from "./support/world.ts";
import type { World } from "./support/world.ts";

type Job = Claimed["jobs"][number];

let world: World;
let ask: Ask;

beforeEach(async () => {
  world = await createWorld();
  ask = world.api({ token: "app", models: { pool: world.pool, storage: world.storage, token: "worker" } });
  await allowModels(true);
  await world.publish(makeRaw("a"), makeRaw("b"));
});

async function allowModels(modelRightsConfirmed: boolean): Promise<void> {
  await syncSources(world.pool, [makeSource({ imageRightsConfirmed: true, modelRightsConfirmed })]);
}

async function post(path: string, body: unknown, token = "worker"): Promise<Answer> {
  return ask(`/v1/models/${path}`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
    body: body instanceof FormData ? body : JSON.stringify(body),
  });
}

async function claim(limit = 1): Promise<Job[]> {
  const { body } = await post("jobs/claim", { limit });
  return claimedSchema.parse(body).jobs;
}

async function handIn({ id, token }: Job, shape: Buffer): Promise<number> {
  const form = new FormData();
  form.set(
    "details",
    JSON.stringify({ token, generator: "pixal3d", version: "1", seed: 7, settings: {}, problems: [] }),
  );
  form.set("shape", new Blob([new Uint8Array(shape)]), "shape.glb");
  form.set("texture", new Blob([new Uint8Array(await makeTexture())]), "texture.webp");
  const { status } = await post(`jobs/${id}/drafts`, form);
  return status;
}

async function readyForReview(product: string): Promise<Reviews["waiting"]["items"][number]> {
  await post("queue", { products: [product] }, "app");
  const job = itemAt(await claim(), 0);
  await handIn(job, makeGlb());
  await post(`jobs/${job.id}/finish`, { token: job.token });
  const { waiting } = await listReviews();
  return itemAt(waiting.items, 0);
}

async function listReviews(): Promise<Reviews> {
  const { body } = await get("reviews");
  return reviewsSchema.parse(body);
}

async function get(path: string, token = "app"): Promise<Answer> {
  return ask(`/v1/models/${path}`, { headers: { authorization: `Bearer ${token}` } });
}

async function letTimePass(): Promise<void> {
  await world.pool.query(
    "UPDATE model_jobs SET next_attempt_at = now(), lease_expires_at = now() - interval '1 second'",
  );
}

async function standings(): Promise<unknown[]> {
  const { rows } = await world.pool.query<Record<string, unknown>>(
    "SELECT status, attempts, error FROM model_jobs ORDER BY id",
  );
  return rows;
}

it("lines a product up once, gives it to one worker, and takes placed products first", async () => {
  expect(await post("queue", { category: "sofa" }, "app")).toMatchObject({ status: 202, body: { queued: 2 } });
  expect(await post("queue", { products: ["shop:b"] }, "app")).toMatchObject({ body: { queued: 0 } });
  const [first] = await claim();
  expect(first).toMatchObject({ product: { id: "shop:b" }, sizes: [{ sceneSize: { x: 2.134 } }] });
  const claims = await Promise.all([claim(), claim(), claim()]);
  expect(claims.flat().map(({ product }) => product.id)).toEqual(["shop:a"]);
});

it("keeps results private, and refuses broken files and workers that lost the job", async () => {
  await post("queue", { products: ["shop:a"] }, "app");
  const lost = itemAt(await claim(), 0);
  await letTimePass();
  const job = itemAt(await claim(), 0);
  const { token } = job;
  expect(await handIn(lost, makeGlb())).toBe(409);
  expect(await handIn(job, makeGlb({ images: [{ uri: "https://evil.test/a.png" }] }))).toBe(422);
  expect(await post(`jobs/${job.id}/finish`, { token })).toMatchObject({ status: 409 });
  expect(world.storage.drafts.size).toBe(0);
  expect(await handIn(job, makeGlb())).toBe(200);
  expect(await post(`jobs/${job.id}/finish`, { token })).toMatchObject({ status: 200 });
  const folder = `drafts/${job.id}/pixal3d/${token}`;
  expect([...world.storage.drafts.keys()]).toEqual([`${folder}/shape.glb`, `${folder}/texture.webp`]);
  await letTimePass();
  expect(await claim()).toEqual([]);
});

it("tries three times, whether the worker reports a failure or dies, and keeps the reason", async () => {
  await post("queue", { products: ["shop:a", "shop:b"] }, "app");
  const [reported] = await claim(2);
  await post(`jobs/${reported?.id}/fail`, { token: reported?.token, reason: "Out of memory" });
  expect(await claim(2)).toEqual([]);
  await letTimePass();
  await claim(2);
  await letTimePass();
  const last = itemAt(await claim(2), 0);
  await post(`jobs/${last.id}/fail`, { token: last.token, reason: "Out of memory" });
  await letTimePass();
  expect(await claim(2)).toEqual([]);
  expect(await standings()).toEqual([
    { status: "failed", attempts: 3, error: "Out of memory" },
    { status: "failed", attempts: 3, error: "The worker stopped answering during the last try." },
  ]);
});

it("hands out and takes in nothing from a store without rights to make models", async () => {
  await post("queue", { source: "shop" }, "app");
  const job = itemAt(await claim(), 0);
  await allowModels(false);
  expect(await claim()).toEqual([]);
  expect(await handIn(job, makeGlb())).toBe(409);
  expect(world.storage.drafts.size).toBe(0);
});

it("keeps the app's token and the worker's token apart", async () => {
  expect(await post("jobs/claim", {}, "app")).toMatchObject({ status: 401 });
  expect(await post("queue", { source: "shop" }, "worker")).toMatchObject({ status: 401 });
  expect(await ask("/v1/products", { headers: { authorization: "Bearer worker" } })).toMatchObject({ status: 401 });
});

it("lets one of two admins who choose at once win, and tells the other", async () => {
  const { job, drafts } = await readyForReview("shop:a");
  const draft = itemAt(drafts, 0).id;
  const picked = { choice: "picked", draft, quarterTurns: 3, reviewer: "ann" };
  const answers = await Promise.all([
    post(`reviews/${job}`, picked, "app"),
    post(`reviews/${job}`, { choice: "neither", reviewer: "bob" }, "app"),
  ]);
  expect(answers.map(({ status }) => status).toSorted((one, other) => one - other)).toEqual([200, 409]);
  const { rows } = await world.pool.query("SELECT reviewer_id, draft_id, quarter_turns FROM model_reviews");
  const annWon = answers[0].status === 200;
  expect(rows).toEqual([
    annWon
      ? { reviewer_id: "ann", draft_id: draft, quarter_turns: 3 }
      : { reviewer_id: "bob", draft_id: null, quarter_turns: 0 },
  ]);
  expect(await post(`reviews/${job}`, picked, "app")).toMatchObject({ status: annWon ? 200 : 409 });
  expect(await listReviews()).toMatchObject({ waiting: { total: 0 } });
});

it("makes new results on Try again, and only lists the product once they are in", async () => {
  const { job } = await readyForReview("shop:a");
  const again = { choice: "again", reviewer: "ann" };
  await Promise.all([1, 2].map(async () => post(`reviews/${job}`, again, "app")));
  expect(await listReviews()).toMatchObject({ waiting: { total: 0 } });
  expect(await post("queue", { products: ["shop:a"] }, "app")).toMatchObject({ body: { queued: 0 } });
  const claimed = await claim(5);
  expect(claimed).toMatchObject([{ product: { id: "shop:a" }, handedIn: [], triedSeeds: [7] }]);
  const next = itemAt(claimed, 0);
  await world.pool.query("UPDATE model_jobs SET attempts = 3 WHERE id = $1", [next.id]);
  await post(`jobs/${next.id}/fail`, { token: next.token, reason: "Out of memory" });
  expect(await listReviews()).toMatchObject({ failed: { items: [{ job: next.id, reason: "Out of memory" }] } });
  expect(await post(`reviews/${next.id}`, { choice: "neither", reviewer: "ann" }, "app")).toMatchObject({
    status: 409,
  });
  expect(await post(`reviews/${next.id}`, again, "app")).toMatchObject({ status: 200 });
  expect(await claim(5)).toHaveLength(1);
});

it("shows drafts to the app only, and nothing of a product that changed or a store that withdrew", async () => {
  const { job, drafts } = await readyForReview("shop:a");
  const { id } = itemAt(drafts, 0);
  const paths = ["reviews", `drafts/${id}/shape`, `drafts/${id}/texture`];
  const asWorker = await Promise.all(paths.map(async (path) => get(path, "worker")));
  const asApp = await Promise.all(paths.map(async (path) => get(path)));
  expect(asWorker.map(({ status }) => status)).toEqual([401, 401, 401]);
  expect(asApp.map(({ status }) => status)).toEqual([200, 200, 200]);
  await world.pool.query(
    "UPDATE products SET published = jsonb_set(published, '{images,0,key}', '\"images/new.webp\"')",
  );
  expect(await listReviews()).toMatchObject({ waiting: { total: 0 } });
  const late = { choice: "picked", draft: id, quarterTurns: 0, reviewer: "ann" };
  expect(await post(`reviews/${job}`, late, "worker")).toMatchObject({ status: 401 });
  expect(await post(`reviews/${job}`, late, "app")).toMatchObject({ status: 409 });
  await allowModels(false);
  expect(await get(`drafts/${id}/shape`)).toMatchObject({ status: 404 });
});

async function scrapeRooms(...more: readonly string[]): Promise<void> {
  const images = ["https://cdn.test/room.jpg", "https://cdn.test/shared.jpg"];
  world.pictures.set("https://cdn.test/room.jpg", await photoOfRoom());
  world.pictures.set("https://cdn.test/shared.jpg", await drawPhoto(FLOOR, PRODUCT));
  await world.scrape([
    makeRaw("a", { images: [...images, "https://cdn.test/alone.jpg"] }),
    makeRaw("b", { images: [...images, ...more] }),
  ]);
}

it("makes models only from a photo of the product alone, also if it comes after the request", async () => {
  await scrapeRooms();
  await world.mirrorBatch({}, 2);
  await post("queue", { source: "shop" }, "app");
  await world.mirror();
  const [job, ...others] = await claim(5);
  expect(others).toEqual([]);
  const { images } = await world.product("shop:a");
  expect(job).toMatchObject({ product: { id: "shop:a" }, pictureUrl: images[2]?.url });
});

it("lists a product that has only photos of rooms, until the store adds another", async () => {
  await scrapeRooms();
  await world.mirror();
  await post("queue", { products: ["shop:b"] }, "app");
  const { failed } = await listReviews();
  expect(failed.items).toMatchObject([{ product: { id: "shop:b" }, reason: ONLY_OTHER_PICTURES }]);
  const again = await post(`reviews/${failed.items[0]?.job}`, { choice: "again", reviewer: "ann" }, "app");
  expect(again).toMatchObject({ status: 409, body: { error: ONLY_OTHER_PICTURES } });

  await scrapeRooms("https://cdn.test/late.jpg");
  await world.mirror();
  expect(await claim(5)).toMatchObject([{ product: { id: "shop:b" } }]);
});

it("judges the photos from before there was a check, and calls nothing failed until then", async () => {
  await world.pool.query("UPDATE product_images SET backdrop = NULL");
  await post("queue", { products: ["shop:a"] }, "app");
  expect(await claim()).toEqual([]);
  expect(await listReviews()).toMatchObject({ failed: { total: 0 } });
  expect(await judgeNextStored(world)).toBe(true);
  expect(await claim()).toMatchObject([{ product: { id: "shop:a" } }]);
});
