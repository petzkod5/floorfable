import { randomUUID } from "node:crypto";
import { env } from "node:process";

import { expect, it } from "vitest";

import type { Product } from "../src/contract.ts";
import { productResponseSchema } from "../src/contract.ts";
import { sniffImage } from "../src/images/sniff-image.ts";
import { S3Storage } from "../src/storage.ts";
import { makeRaw } from "./support/make.ts";
import { createWorld } from "./support/world.ts";

const SITE = "https://floorfable.test";
const { S3_TEST_ENDPOINT: endpoint = "", S3_TEST_ACCESS_KEY = "", S3_TEST_SECRET_KEY = "" } = env;

function openBucket(bucket: string): S3Storage {
  return new S3Storage({
    endpoint,
    region: "us-east-1",
    bucket,
    accessKeyId: S3_TEST_ACCESS_KEY,
    secretAccessKey: S3_TEST_SECRET_KEY,
    manageBucket: true,
    corsOrigins: [SITE],
  });
}

async function publishFrom(storage: S3Storage, imageBaseUrl: string): Promise<Product> {
  const world = await createWorld();
  await world.scrape([makeRaw("a")]);
  await world.mirrorBatch({ storage });
  const { body } = await world.api({ imageBaseUrl })("/v1/products/shop:a");
  return productResponseSchema.parse(body).product;
}

async function expectPicture(url: string): Promise<void> {
  const response = await fetch(url, { headers: { origin: SITE } });
  expect(response.status, url).toBe(200);
  expect(response.headers.get("access-control-allow-origin")).toMatch(/^(?:\*|https:\/\/floorfable\.test)$/u);
  expect(response.headers.get("content-type")).toBe("image/webp");
  expect(response.headers.get("cache-control")).toContain("immutable");
  expect(sniffImage(Buffer.from(await response.arrayBuffer()))).toBe("image/webp");
}

it.skipIf(endpoint === "")("serves mirrored pictures to other sites from a real S3 store", async () => {
  const bucket = `catalog-test-${randomUUID()}`;
  const storage = openBucket(bucket);
  await storage.prepareBucket();
  await storage.prepareBucket();
  await storage.putPrivate("drafts/1/shape.glb", Buffer.from("glTF"), "model/gltf-binary");
  expect(await storage.getPrivate("drafts/1/shape.glb")).toEqual(Buffer.from("glTF"));
  expect(await storage.getPrivate("drafts/2/shape.glb")).toBeNull();
  const { images } = await publishFrom(storage, `${endpoint}/${bucket}`);
  storage.close();
  expect(images).toHaveLength(1);
  await Array.fromAsync(
    images.flatMap(({ url, thumbnailUrl }) => [url, thumbnailUrl]),
    expectPicture,
  );
  const list = await fetch(`${endpoint}/${bucket}`);
  expect(list.status).toBe(403);
  const draft = await fetch(`${endpoint}/${bucket}/drafts/1/shape.glb`);
  expect(draft.status).toBe(403);
});

it.skipIf(endpoint === "")("serves models to other sites until their store's are removed", async () => {
  const bucket = `catalog-test-${randomUUID()}`;
  const storage = openBucket(bucket);
  await storage.prepareBucket();
  const keys = ["models/shop/a.glb", "models/shop/b.webp", "models/shop-two/a.glb"];
  await Promise.all(keys.map(async (key) => storage.put(key, Buffer.from("glTF"), "model/gltf-binary")));
  const read = async (key: string): Promise<Response> =>
    fetch(`${endpoint}/${bucket}/${key}`, { headers: { origin: SITE } });
  const served = await read("models/shop/a.glb");
  expect(served.headers.get("access-control-allow-origin")).toMatch(/^(?:\*|https:\/\/floorfable\.test)$/u);
  expect(served.headers.get("cache-control")).toContain("immutable");
  expect(await storage.removeFolder("models/shop/")).toBe(2);
  const answers = await Promise.all(keys.map(async (key) => read(key)));
  storage.close();
  expect(answers.map(({ ok }) => ok)).toEqual([false, false, true]);
});
