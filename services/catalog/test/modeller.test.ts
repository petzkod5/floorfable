import { beforeEach, expect, it } from "vitest";

import { syncSources } from "../src/ingest/sync-sources.ts";
import { GeneratorDownError } from "../src/modeller/generator-down-error.ts";
import { boundsOf } from "../src/modeller/mesh/mesh.ts";
import { readMesh } from "../src/modeller/mesh/read-glb.ts";
import { queueModels } from "../src/models/queue-models.ts";
import { Workshop } from "./support/fake-modeller.ts";
import { makeRaw, makeSource } from "./support/make.ts";
import { createWorld } from "./support/world.ts";
import type { World } from "./support/world.ts";

let world: World;
let workshop: Workshop;

beforeEach(async () => {
  world = await createWorld();
  workshop = new Workshop(world);
  await syncSources(world.pool, [makeSource({ imageRightsConfirmed: true, modelRightsConfirmed: true })]);
  await world.publish(makeRaw("a"), makeRaw("b"));
  await queueModels(world.pool, { products: ["shop:a", "shop:b"] });
});

async function crash(): Promise<never> {
  await Promise.resolve();
  throw new Error("Out of memory");
}

async function goDown(): Promise<never> {
  await Promise.resolve();
  throw new GeneratorDownError("ComfyUI is off");
}

async function loseJobs(): Promise<unknown> {
  return world.pool.query("UPDATE model_jobs SET lease_token = lease_token + 1");
}

async function jobs(): Promise<unknown[]> {
  const { rows } = await world.pool.query<Record<string, unknown>>(
    `SELECT j.status, j.attempts, j.lease_expires_at IS NULL AS free, array_agg(d.generator ORDER BY d.generator) AS drafts,
       count(d.shape_key)::int AS files FROM model_jobs j LEFT JOIN model_drafts d ON d.job_id = j.id GROUP BY j.id ORDER BY j.id`,
  );
  return rows;
}

it("takes a batch through one generator and then the other, and hands in fitted drafts", async () => {
  await workshop.modeller([workshop.generator("one"), workshop.generator("two")]).runUntilEmpty();
  const drafted = { status: "drafted", attempts: 1, free: true, drafts: ["one", "two"], files: 2 };
  expect(await jobs()).toEqual([drafted, drafted]);
  expect(workshop.steps).toEqual(["one", "one", "unload", "two", "two", "unload"]);
  const shapes = [...world.storage.drafts].filter(([key]) => key.endsWith(".glb")).map(([, file]) => file);
  const wrong = shapes.map((file) => boundsOf(readMesh(file)).size).filter(({ x }) => Math.abs(x / 2.134 - 1) > 0.02);
  expect([shapes.length, wrong]).toEqual([4, []]);
});

it("keeps one generator's result when the other crashes", async () => {
  await workshop.modeller([workshop.generator("one", crash), workshop.generator("two")]).runBatch();
  const drafted = { status: "drafted", attempts: 1, free: true, drafts: ["one", "two"], files: 1 };
  expect(await jobs()).toEqual([drafted, drafted]);
});

it("leaves a job for another try when every generator crashes", async () => {
  await workshop.modeller([workshop.generator("one", crash), workshop.generator("two", crash)]).runBatch();
  const waiting = { status: "waiting", attempts: 1, free: true, drafts: [null], files: 0 };
  expect(await jobs()).toEqual([waiting, waiting]);
});

it("gives jobs back without using up a try when it is stopped or a generator is down", async () => {
  const stop = new AbortController();
  const stopped = workshop.generator("two", async (signal) => {
    stop.abort();
    await Promise.resolve();
    signal.throwIfAborted();
  });
  await workshop.modeller([workshop.generator("one"), stopped], stop.signal).runBatch();
  const givenBack = { status: "waiting", attempts: 0, free: true, drafts: ["one"], files: 1 };
  expect(await jobs()).toEqual([givenBack, givenBack]);

  const down = workshop.generator("two", goDown);
  await expect(workshop.modeller([workshop.generator("one"), down]).runBatch()).rejects.toThrow("ComfyUI is off");
  expect(await jobs()).toEqual([givenBack, givenBack]);

  workshop.steps.length = 0;
  await workshop.modeller([workshop.generator("one"), workshop.generator("two")]).runBatch();
  expect(workshop.steps).toEqual(["two", "two", "unload"]);
});

it("drops a job that isn't its own any more", async () => {
  await workshop.modeller([workshop.generator("one", loseJobs), workshop.generator("two")]).runBatch();
  const lost = { status: "waiting", attempts: 1, free: false, drafts: [null], files: 0 };
  expect(await jobs()).toEqual([lost, lost]);
  expect(workshop.steps).toEqual(["one", "one", "unload"]);
});
