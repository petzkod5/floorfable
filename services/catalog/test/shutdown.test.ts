import { beforeEach, expect, it } from "vitest";

import type { AdapterContext } from "../src/adapters/types.ts";
import type { HttpClient } from "../src/http-types.ts";
import type { RawProduct } from "../src/types.ts";
import { fakeHttp } from "./support/fake-http.ts";
import { listing } from "./support/listing.ts";
import { makeRaw, makeSource } from "./support/make.ts";
import { createWorld } from "./support/world.ts";
import type { World } from "./support/world.ts";

const SHOP = makeSource({ imageRightsConfirmed: true, detailPages: true });
const BARE = makeRaw("a", { description: "So comfy." });
const FREE_AND_DUE = { free: true, failure_streak: 0, due: true };

let world: World;

beforeEach(async () => {
  world = await createWorld();
});

async function store(): Promise<unknown> {
  const { rows } = await world.pool.query(
    "SELECT lease_owner IS NULL AS free, failure_streak, next_run_at <= now() AS due FROM sources",
  );
  return rows[0];
}

it("gives a store back, due now, when the worker stops while reading its listing", async () => {
  const stop = new AbortController();
  async function* shopify({ signal }: AdapterContext): AsyncGenerator<RawProduct> {
    yield await Promise.resolve(makeRaw("a"));
    stop.abort();
    signal?.throwIfAborted();
    return { complete: true, stillListed: [] };
  }
  await world.worker({ adapters: { shopify }, signal: stop.signal }).runNext();

  expect(await store()).toStrictEqual(FREE_AND_DUE);
  await expect(world.worker().runNext({ sourceId: "shop", evenIfNotDue: false })).resolves.not.toBeNull();
});

it("gives a store back, due now, when the worker stops while reading its product pages", async () => {
  const stop = new AbortController();
  const createHttp = (signal: AbortSignal): HttpClient => {
    const http = fakeHttp({});
    return {
      ...http,
      get: async (url) => {
        stop.abort();
        signal.throwIfAborted();
        return http.get(url);
      },
    };
  };
  await world
    .worker({ sources: [SHOP], adapters: listing([BARE]), createHttp, signal: stop.signal })
    .runNext()
    .catch(() => null);

  expect(await store()).toStrictEqual(FREE_AND_DUE);
});
