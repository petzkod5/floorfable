import { beforeEach, expect, it, vi } from "vitest";

import type { ScanReport } from "../src/adapters/types.ts";
import { claim as claimSource, finish, renew } from "../src/ingest/leases.ts";
import { archiveUnseen, markListed } from "../src/ingest/listed.ts";
import { saveProducts } from "../src/ingest/save-products.ts";
import { syncSources } from "../src/ingest/sync-sources.ts";
import type { Lease } from "../src/ingest/types.ts";
import { itemAt } from "../src/item-at.ts";
import { normalizeProduct } from "../src/products/normalize.ts";
import type { ProductRecord, RawProduct } from "../src/types.ts";
import { makeRaw, makeSource } from "./support/make.ts";
import { createWorld } from "./support/world.ts";
import type { World } from "./support/world.ts";

const NO_COUNTS = { seen: 0, saved: 0, skipped: 0, archived: 0, sized: 0 };

let world: World;

beforeEach(async () => {
  world = await createWorld();
});

async function tryToClaim(owner: string): Promise<Lease | null> {
  return claimSource(world.pool, owner, 60_000, { evenIfNotDue: true });
}

async function claim(owner: string): Promise<Lease> {
  const lease = await tryToClaim(owner);
  if (!lease) {
    throw new Error(`${owner} got no lease.`);
  }
  return lease;
}

async function expireLeases(): Promise<void> {
  await world.pool.query("UPDATE sources SET lease_expires_at = now() - interval '1 second'");
}

async function runStatuses(): Promise<string[]> {
  const { rows } = await world.pool.query<{ status: string }>("SELECT status FROM scrape_runs ORDER BY id");
  return rows.map(({ status }) => status);
}

function record(id: string): ProductRecord {
  const result = normalizeProduct(makeRaw(id), makeSource());
  if ("skipped" in result) {
    throw new Error(result.skipped);
  }
  return result.product;
}

async function leaseEnd(): Promise<number> {
  const { rows } = await world.pool.query<{ end: Date }>('SELECT lease_expires_at AS "end" FROM sources');
  return itemAt(rows, 0).end.getTime();
}

async function* readUntilRenewed(): AsyncGenerator<RawProduct, ScanReport> {
  const firstEnd = await leaseEnd();
  yield makeRaw("a");
  await vi.waitFor(async () => expect(await leaseEnd()).toBeGreaterThan(firstEnd), { timeout: 20_000 });
  return { complete: true, stillListed: [] };
}

it("gives a store to one worker, however many ask", async () => {
  const claims = await Promise.all(Array.from({ length: 8 }, async (_, index) => tryToClaim(`w${index}`)));
  expect(claims.filter((lease) => lease !== null)).toHaveLength(1);
});

it("lets a restarted worker leave a live run alone, and pick up a dead one", async () => {
  const first = await claim("a");
  await syncSources(world.pool, [makeSource({ imageRightsConfirmed: true })], false);
  expect(await tryToClaim("b")).toBeNull();
  expect(await runStatuses()).toEqual(["running"]);

  await expireLeases();
  const second = await claim("b");
  expect(second.runId).not.toBe(first.runId);
  expect(await runStatuses()).toEqual(["failed", "running"]);
});

it("stops a worker that lost its store from writing anything", async () => {
  const { pool } = world;
  const old = await claim("a");
  await expireLeases();
  const current = await claim("b");
  const refusal = { name: "LeaseLostError" };
  await expect(saveProducts(pool, old, [record("x")])).rejects.toMatchObject(refusal);
  await expect(markListed(pool, old, ["x"])).rejects.toMatchObject(refusal);
  await expect(archiveUnseen(pool, old, { minimum: 1, share: 0.5 })).rejects.toMatchObject(refusal);
  const outcome = { status: "success", error: null, counts: NO_COUNTS } as const;
  await expect(finish(pool, old, outcome, { refreshMs: 1, retryMs: 1 })).rejects.toMatchObject(refusal);
  expect(await renew(pool, old, 60_000)).toBe(false);
  expect(await renew(pool, current, 60_000)).toBe(true);
  await saveProducts(pool, current, [record("x")]);
  expect(await world.standing("shop:x")).not.toBeNull();
});

it("renews leases while a long reading is under way", async () => {
  expect(await world.worker({ adapters: { shopify: readUntilRenewed }, leaseMs: 3000 }).runNext()).toMatchObject({
    status: "success",
  });
});

it("lets a lease run out when a run dies on a database error, so no store is stuck", async () => {
  await world.pool.query("ALTER TABLE products ADD CONSTRAINT broken CHECK (external_id <> 'bad')");
  await expect(world.scrape([makeRaw("bad")])).rejects.toThrow(/broken/u);
  await expireLeases();
  expect(await world.scrape([makeRaw("good")])).toMatchObject({ status: "success" });
});
