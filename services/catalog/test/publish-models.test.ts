import { beforeEach, expect, it } from "vitest";

import { syncSources } from "../src/ingest/sync-sources.ts";
import { rugsWithoutModels } from "../src/migrations/rugs-without-models.ts";
import { claimJobs } from "../src/models/jobs.ts";
import { queueModels } from "../src/models/queue-models.ts";
import { readShape } from "../src/models/shape/read-shape.ts";
import { sizeOf } from "../src/models/shape/shape.ts";
import { allowModelsAgain, takeBackModels } from "../src/models/take-back-models.ts";
import { makeBox } from "./support/make-box.ts";
import { makeRaw, makeSource } from "./support/make.ts";
import { ModelDesk, PICKED, SOFA } from "./support/model-desk.ts";
import { drawPhoto } from "./support/picture.ts";
import { createWorld } from "./support/world.ts";
import type { World } from "./support/world.ts";

let world: World;
let desk: ModelDesk;

beforeEach(async () => {
  world = await createWorld();
  desk = new ModelDesk(world);
  await desk.open();
});

it("publishes a turned pick at its true size, under names made from its content", async () => {
  expect(await desk.model()).toEqual({ status: "none" });
  await desk.makeDraft(makeBox({ ...SOFA, x: SOFA.x * 1.01 }));
  await desk.choose({ choice: "picked", quarterTurns: 1 });
  expect(await desk.model()).toEqual({ status: "queued" });
  await desk.publish();
  const [shape = "", texture = ""] = desk.publicFiles();
  expect(`${shape} ${texture}`).toMatch(/^models\/shop\/[0-9a-f]{64}\.glb models\/shop\/[0-9a-f]{64}\.webp$/u);
  const model = await desk.model();
  expect(model).toMatchObject({
    shapeUrl: `https://pictures.test/catalog/${shape}`,
    textureUrl: `https://pictures.test/catalog/${texture}`,
  });
  const { x, y, z } = sizeOf(readShape(world.storage.objects.get(shape)?.body ?? Buffer.alloc(0)));
  const scale = model?.status === "ready" ? model.scale : { x: 0, y: 0, z: 0 };
  expect(x / SOFA.x).toBeCloseTo(1.01, 5);
  expect([x * scale.x, y * scale.y, z * scale.z].map((side) => Number(side.toFixed(5)))).toEqual(Object.values(SOFA));
});

it("publishes as a whole or not at all, and only once, however often it is tried", async () => {
  await desk.makeDraft(makeBox(SOFA));
  await desk.choose(PICKED);
  world.storage.failAfter(1);
  await desk.publish();
  expect(desk.publicFiles()).toHaveLength(1);
  expect(await desk.model()).toEqual({ status: "queued" });
  expect(await desk.publish()).toBe(false);
  world.storage.failAfter(Infinity);
  await desk.letTimePass();
  await Promise.all([desk.publish(), desk.publish()]);
  expect(await desk.model()).toMatchObject({ status: "ready" });
  expect(await desk.publish()).toBe(false);
  expect(desk.publicFiles()).toHaveLength(2);
});

it("doesn't publish what fails the last check, says why, and lets it be made again", async () => {
  await desk.pickAndPublish(makeBox(SOFA, 0.05));
  expect(desk.publicFiles()).toEqual([]);
  expect(await desk.model()).toEqual({ status: "failed" });
  expect(await desk.reviews()).toMatchObject({
    waiting: { total: 0 },
    failed: { items: [{ reason: "The picked model can't be published. It stands 5 cm above the floor." }] },
  });
  await desk.choose({ choice: "again" });
  expect(await desk.model()).toEqual({ status: "queued" });
  await desk.pickAndPublish(makeBox(SOFA));
  expect(await desk.model()).toMatchObject({ status: "ready" });
});

it("keeps the old model until another is picked, and when the product is delisted", async () => {
  await desk.pickAndPublish(makeBox(SOFA));
  const first = await desk.model();
  await desk.changePicture("new");
  await desk.makeDraft(makeBox(SOFA));
  await desk.choose({ choice: "neither" });
  expect(await desk.model()).toEqual(first);
  await desk.changePicture("newer");
  await desk.pickAndPublish(makeBox({ ...SOFA, x: 2.12 }));
  const second = await desk.model();
  expect(second).toMatchObject({ status: "ready" });
  expect(second).not.toEqual(first);
  await syncSources(world.pool, [makeSource({ enabled: false })]);
  expect(await desk.model()).toEqual(second);
});

it("keeps a pick made from a photo that isn't chosen any more, and doesn't make the product again", async () => {
  await desk.makeDraft(makeBox(SOFA));
  await desk.choose(PICKED);
  await world.pool.query("UPDATE product_images SET backdrop = 'other'");
  expect(await desk.model()).toEqual({ status: "queued" });
  await desk.publish();
  const model = await desk.model();
  expect(model).toMatchObject({ status: "ready" });
  world.pictures.set("https://cdn.test/new.jpg", await drawPhoto('<circle cx="320" cy="240" r="90"/>'));
  await world.publish(makeRaw("a", { images: ["https://cdn.test/a.jpg", "https://cdn.test/new.jpg"] }));
  expect(await queueModels(world.pool, { products: ["shop:a"] })).toBe(0);
  expect(await desk.model()).toEqual(model);
});

it("takes a store's models back for good, also while one is being published", async () => {
  await world.storage.put("models/shop-two/same.glb", makeBox(SOFA), "model/gltf-binary");
  await desk.makeDraft(makeBox(SOFA));
  await desk.choose(PICKED);
  await Promise.all([desk.publish(), takeBackModels(world, "shop")]);
  await desk.letTimePass();
  await desk.allowModels();
  expect(await desk.publish()).toBe(false);
  expect(desk.publicFiles()).toEqual(["models/shop-two/same.glb"]);
  expect(await desk.model()).toEqual({ status: "none" });
});

it("publishes the picks of a store again that changed its mind", async () => {
  await desk.pickAndPublish(makeBox(SOFA));
  expect(await takeBackModels(world, "shop")).toEqual({ products: 1, files: 2 });
  await allowModelsAgain(world.pool, "shop");
  await desk.allowModels();
  await desk.publish();
  expect(await desk.model()).toMatchObject({ status: "ready" });
});

it("makes no model of a rug, and takes back what was queued or picked before", async () => {
  const products = ["shop:a"];
  const becomeRug = async (): Promise<unknown> =>
    world.pool.query("UPDATE products SET published = jsonb_set(published, '{category}', '\"rug\"')");
  await desk.pickAndPublish(makeBox(SOFA));
  await desk.changePicture("new");
  expect(await queueModels(world.pool, { products })).toBe(1);
  await becomeRug();
  expect(await desk.model()).toEqual({ status: "none" });
  expect(await claimJobs(world.pool, 1)).toEqual([]);
  await world.pool.query(rugsWithoutModels.sql);
  const { rows } = await world.pool.query(
    `SELECT coalesce(r.refusal, j.error) AS reason, m.job_id AS published
     FROM model_jobs j LEFT JOIN model_reviews r ON r.job_id = j.id LEFT JOIN published_models m ON m.job_id = j.id`,
  );
  const ended = { reason: "The 3D generators lose the pattern of a rug.", published: null };
  expect(rows).toEqual([ended, ended]);
  await desk.changePicture("newer");
  await becomeRug();
  expect(await queueModels(world.pool, { products })).toBe(0);
});
