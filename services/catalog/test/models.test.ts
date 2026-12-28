import { beforeEach, expect, it } from "vitest";

import { syncSources } from "../src/ingest/sync-sources.ts";
import { itemAt } from "../src/item-at.ts";
import { claimedSchema } from "../src/model-contract.ts";
import type { Claimed } from "../src/model-contract.ts";
import type { Answer, Ask } from "./support/ask.ts";
import { makeRaw, makeSource } from "./support/make.ts";
import { makeGlb, makeTexture } from "./support/model-files.ts";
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
