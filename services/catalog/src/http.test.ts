import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { fakeWeb, page, pagesAsked } from "../test/support/fake-web.ts";
import type { FakeWeb } from "../test/support/fake-web.ts";
import type { HttpClient } from "./http-types.ts";
import { createFetcher } from "./http.ts";
import { itemAt } from "./item-at.ts";

const DELAY_MS = 1000;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
});

async function letTimePass(ms: number): Promise<void> {
  await Promise.resolve(vi.setSystemTime(Date.now() + ms));
}

function withPassingTime({ userAgent, fetch }: FakeWeb): HttpClient {
  return createFetcher({ userAgent, fetch, sleep: letTimePass, delayMs: DELAY_MS });
}

function gapBetween({ calls }: FakeWeb, first: string, second: string): number {
  const timeOf = (wanted: string): number =>
    itemAt(
      calls.filter(({ url }) => url === wanted),
      0,
    ).at;
  return timeOf(second) - timeOf(first);
}

it("waits between requests to the same site but not between sites", async () => {
  const web = fakeWeb({});
  const http = withPassingTime(web);
  await http.get("https://a.test/1");
  await http.get("https://a.test/2");
  await http.get("https://b.test/1");
  expect(gapBetween(web, "https://a.test/robots.txt", "https://a.test/1")).toBe(DELAY_MS);
  expect(gapBetween(web, "https://a.test/1", "https://a.test/2")).toBe(DELAY_MS);
  expect(gapBetween(web, "https://a.test/2", "https://b.test/robots.txt")).toBe(0);
});

it("slows down to the store's crawl delay", async () => {
  const web = fakeWeb({ "https://a.test/robots.txt": page("User-agent: *\nCrawl-delay: 3") });
  const http = withPassingTime(web);
  await http.get("https://a.test/1");
  await http.get("https://a.test/2");
  expect(gapBetween(web, "https://a.test/1", "https://a.test/2")).toBe(3000);
});

it("refuses what robots.txt forbids, without asking the store", async () => {
  const web = fakeWeb({ "https://a.test/robots.txt": page("User-agent: *\nDisallow: /secret") });
  await expect(createFetcher(web).get("https://a.test/secret/page")).rejects.toMatchObject({ name: "RobotsError" });
  expect(web.calls.map(({ url }) => url)).toEqual(["https://a.test/robots.txt"]);
});

it("stops when robots.txt can't be read", async () => {
  const broken = fakeWeb({ "https://a.test/robots.txt": page("", { status: 503 }) });
  const answer = createFetcher({ ...broken, retries: 1 }).get("https://a.test/x");
  await expect(answer).rejects.toMatchObject({ name: "RobotsError" });
});

it("stays out when robots.txt itself is refused, and asks for it again after an hour", async () => {
  const robots = [page("no", { status: 403 }), page("")];
  const web = fakeWeb({ "https://a.test/robots.txt": robots, "https://a.test/x": page("ok") });
  const http = createFetcher(web);
  await expect(http.get("https://a.test/x")).rejects.toMatchObject({ name: "RobotsError", forbidden: false });
  await expect(http.get("https://a.test/x")).rejects.toMatchObject({ name: "RobotsError", forbidden: false });
  expect(web.calls).toHaveLength(1);
  await letTimePass(3_600_000);
  expect(await http.get("https://a.test/x")).toMatchObject({ text: "ok" });
});

it("tries again after a busy answer and honours Retry-After", async () => {
  const busy = page("busy", { status: 429, headers: { "retry-after": "7" } });
  const web = fakeWeb({ "https://a.test/x": [busy, page("ok")] });
  expect(await createFetcher(web).get("https://a.test/x")).toMatchObject({ text: "ok" });
  expect(web.waits).toContain(7000);
});

it("backs off twice as long after each network error and gives up in the end", async () => {
  const web = fakeWeb({ "https://a.test/x": new TypeError("fetch failed") });
  const http = createFetcher({ ...web, delayMs: 0, retries: 2 });
  await expect(http.get("https://a.test/x")).rejects.toThrow(/Couldn't reach a\.test/u);
  expect(pagesAsked(web)).toHaveLength(3);
  expect(web.waits).toEqual([1000, 2000]);
});
