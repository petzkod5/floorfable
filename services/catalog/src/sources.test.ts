import { expect, it } from "vitest";

import { loadSources, parseSources } from "./sources.ts";

const GOOD = { id: "a", name: "A", type: "shopify", baseUrl: "https://a.test" };

const MISTAKES = [{ id: "Not OK" }, { baseUrl: "not a url" }, { detailpages: true }];

it.each(MISTAKES)("turns away a store with a mistake in it: %j", (mistake) => {
  expect(() => parseSources([{ ...GOOD, ...mistake }])).toThrow();
});

it("accepts the list that ships with the service", async () => {
  const sources = await loadSources(new URL("../sources.json", import.meta.url));
  expect(sources.length).toBeGreaterThan(0);
  expect(sources.some(({ imageRightsConfirmed }) => imageRightsConfirmed)).toBe(false);
});

it("turns away two stores with one id", () => {
  expect(() => parseSources([GOOD, GOOD])).toThrow(/share the id "a"/u);
});
