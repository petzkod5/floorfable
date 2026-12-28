import { expect, it } from "vitest";

import { parseSources } from "./sources.ts";

const GOOD = { id: "a", name: "A", type: "shopify", baseUrl: "https://a.test" };

const MISTAKES = [{ id: "Not OK" }, { baseUrl: "not a url" }, { detailpages: true }];

it.each(MISTAKES)("turns away a store with a mistake in it: %j", (mistake) => {
  expect(() => parseSources([{ ...GOOD, ...mistake }])).toThrow();
});

it("turns away two stores with one id", () => {
  expect(() => parseSources([GOOD, GOOD])).toThrow(/share the id "a"/u);
});
