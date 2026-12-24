import { afterEach, beforeEach, expect, it } from "vitest";

import { MemoryCache } from "../src/cache.ts";
import type { Ask } from "./support/ask.ts";
import { makeRaw } from "./support/make.ts";
import { createWorld } from "./support/world.ts";
import type { World } from "./support/world.ts";

const TWO_DAYS_MS = 2 * 86_400_000;

let world: World;

beforeEach(async () => {
  world = await createWorld();
});

afterEach(async () => {
  await world.drop();
});

function copyWithClock(now: () => number): Ask {
  return world.api({ cache: new MemoryCache(500, now), cacheTtlMs: 120_000, now });
}

async function statusOf(ask: Ask, path: string, headers: Record<string, string> = {}): Promise<number> {
  const { status } = await ask(path, { headers });
  return status;
}

it("reaches every copy of the API within the time limit, without telling them", async () => {
  let time = Date.now();
  const copies = [copyWithClock(() => time), copyWithClock(() => time)];
  const totals = async (query = ""): Promise<unknown[]> => {
    const answers = await Promise.all(copies.map(async (ask) => ask(`/v1/products${query}`)));
    return answers.map(({ body }) => body);
  };
  expect(await totals()).toMatchObject([{ total: 0 }, { total: 0 }]);
  await world.publish(makeRaw("a"));
  time += 60_000;
  expect(await totals()).toMatchObject([{ total: 0 }, { total: 0 }]);
  expect(await totals("?offset=0&limit=24")).toMatchObject([{ total: 0 }, { total: 0 }]);
  time += 60_001;
  expect(await totals()).toMatchObject([{ total: 1 }, { total: 1 }]);
});

it("needs the token when there is one", async () => {
  const ask = world.api({ token: "secret" });
  expect(await statusOf(ask, "/v1/products")).toBe(401);
  expect(await statusOf(ask, "/v1/products", { authorization: "Bearer wrong" })).toBe(401);
  expect(await statusOf(ask, "/v1/products", { authorization: "Bearer secret" })).toBe(200);
});

it("turns browsers away when it only listens on this computer", async () => {
  const ask = world.api({ loopbackOnly: true });
  expect(await statusOf(ask, "/v1/products", { "sec-fetch-site": "cross-site" })).toBe(403);
  expect(await statusOf(ask, "/v1/products", { host: "evil.test" })).toBe(403);
});

it("tells alive, ready and fresh apart", async () => {
  const ask = world.api();
  expect(await statusOf(ask, "/health/live")).toBe(200);
  expect(await statusOf(ask, "/health/ready")).toBe(200);
  expect(await ask("/health/ingestion")).toMatchObject({ status: 503, body: { ok: false, stale: ["shop"] } });
  await world.scrape([makeRaw("a")]);
  expect(await statusOf(ask, "/health/ingestion")).toBe(200);
  const later = world.api({ now: () => Date.now() + TWO_DAYS_MS });
  expect(await statusOf(later, "/health/ingestion")).toBe(503);
});

it("only moves a product's updatedAt when something a visitor could see changed", async () => {
  await world.publish(makeRaw("a"));
  const before = await world.product("shop:a");
  await world.scrape([makeRaw("a")]);
  expect(await world.product("shop:a")).toMatchObject({ updatedAt: before.updatedAt });
  await world.scrape([makeRaw("a", { title: "Thatcher Sofa II" })]);
  const after = await world.product("shop:a");
  expect(after.updatedAt).not.toBe(before.updatedAt);
});
