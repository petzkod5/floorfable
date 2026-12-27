import { expect, it } from "vitest";

import { matchesPattern } from "./robots-pattern.ts";
import { Robots } from "./robots.ts";

const RULES = `User-agent: *
Disallow: /cart
Disallow: /collections/*+*
Allow: /cart/public
Crawl-delay: 2

User-agent: floorfablecatalogbot
Disallow: /private$
`;

function forUs(text: string): Robots {
  return Robots.parse(text, "FloorfableCatalogBot");
}

it("uses the group that names us instead of the general one", () => {
  const rules = forUs(RULES);
  expect(rules.allows("/private")).toBe(false);
  expect(rules.allows("/private/page")).toBe(true);
  expect(rules.allows("/cart")).toBe(true);
});

it("follows the general group, wildcards and the longest match", () => {
  const general = Robots.parse(RULES, "SomeoneElse");
  expect(general.allows("/cart")).toBe(false);
  expect(general.allows("/cart/public")).toBe(true);
  expect(general.allows("/collections/sofas+red")).toBe(false);
  expect(general.allows("/collections/sofas")).toBe(true);
  expect(general.allows("/products.json?limit=250")).toBe(true);
  expect(general.crawlDelayMs).toBe(2000);
});

it("only takes a group for a name that is exactly ours, not one that happens to be part of it", () => {
  const rules = forUs("User-agent: bot\nDisallow: /\n\nUser-agent: *\nDisallow: /cart");
  expect(rules.allows("/products.json")).toBe(true);
  expect(rules.allows("/cart")).toBe(false);
});

it("takes no time over a pattern made to be slow", () => {
  const started = performance.now();
  expect(matchesPattern(`/${"*a".repeat(200)}*b`, `/${"a".repeat(20_000)}`)).toBe(false);
  expect(performance.now() - started).toBeLessThan(2000);
});
