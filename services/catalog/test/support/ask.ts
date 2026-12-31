import { createApi } from "../../src/api/create-api.ts";
import type { ApiOptions } from "../../src/api/create-api.ts";
import { MemoryCache } from "../../src/cache.ts";
import type { ReadStore } from "../../src/read/read-store.ts";
import { recordingLog } from "./logs.ts";

export type Answer = { status: number; headers: Headers; body: unknown };

export type Ask = (path: string, init?: RequestInit) => Promise<Answer>;

export const IMAGE_BASE = "https://pictures.test/catalog";

const DAY_MS = 86_400_000;

export function askApi(store: ReadStore, overrides: Partial<ApiOptions> = {}): Ask {
  const handle = createApi({
    store,
    cache: new MemoryCache(),
    cacheTtlMs: 0,
    staleAfterMs: DAY_MS,
    imageBaseUrl: IMAGE_BASE,
    token: null,
    loopbackOnly: false,
    models: null,
    log: recordingLog(),
    ...overrides,
  });
  return async (path, init) => {
    const response = await handle(new Request(`http://localhost${path}`, init));
    const text = await response.text();
    const isJson = response.headers.get("content-type")?.includes("json") === true;
    const body: unknown = isJson ? JSON.parse(text) : text || null;
    return { status: response.status, headers: response.headers, body };
  };
}
