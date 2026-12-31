import { expect, it } from "vitest";

import { itemAt } from "../item-at.ts";
import type { ProductRecord, RawProduct, VariantRecord } from "../types.ts";
import { normalizeProduct } from "./normalize.ts";
import type { SourceDefaults } from "./normalize.ts";
import { toCents } from "./price.ts";

const defaults: SourceDefaults = { id: "shop", currency: "USD", defaultUnit: "in" };

function raw(overrides: Partial<RawProduct> = {}): RawProduct {
  return {
    externalId: "42",
    url: "https://shop.test/products/thatcher-sofa",
    title: "Thatcher Sofa",
    brand: "Shop",
    description: "<p>A deep sofa.</p>",
    productType: "Sofa",
    images: ["https://cdn.test/a.jpg"],
    variants: [{ title: "Default Title", sku: "s1", price: "1000.00", available: true }],
    ...overrides,
  };
}

function product(overrides: Partial<RawProduct> = {}): ProductRecord {
  const result = normalizeProduct(raw(overrides), defaults);
  if (!("product" in result)) {
    throw new Error(`Skipped: ${result.skipped}`);
  }
  return result.product;
}

function sized(description: string, defaultUnit: "in" | "cm" = "in"): VariantRecord {
  const result = normalizeProduct(raw({ description }), { ...defaults, defaultUnit });
  return itemAt("product" in result ? result.product.variants : [], 0);
}

function heightOf(title: string, description: string): number | null {
  return itemAt(product({ title, description }).variants, 0).dimensions.heightCm;
}

it("reads prices the way stores print them", () => {
  expect(toCents(19.99)).toBe(1999);
  expect(toCents("$1,299.50")).toBe(129_950);
  expect(toCents("1.299,00 €")).toBe(129_900);
  expect(toCents("1.299 €")).toBe(129_900);
  expect(toCents("1 299,50 kr")).toBe(129_950);
  expect(toCents("1,299,000")).toBe(129_900_000);
  expect(toCents("49,9")).toBe(4990);
});

it("treats zero, missing and unreadable prices as no price", () => {
  expect(toCents("0.00")).toBeNull();
  expect(toCents(0)).toBeNull();
  expect(toCents("call us")).toBeNull();
});

it("makes a record with a category, options and ids that name the store", () => {
  const found = product();
  expect(found).toMatchObject({
    id: "shop:42",
    title: "Thatcher Sofa",
    category: "sofa",
    description: "A deep sofa.",
  });
  expect(found.searchTerms).toContain("couch");
  expect(found.variants).toMatchObject([
    {
      id: "shop:42:s1",
      title: null,
      sku: "s1",
      priceCents: 100_000,
      compareAtCents: null,
      currency: "USD",
      inStock: true,
    },
  ]);
});

it("keeps price and stock with the option they belong to", () => {
  const found = product({
    variants: [
      { title: 'Sofa 88"', price: "4195.00", compareAtPrice: "4695.00", available: true },
      { title: 'Sofa 72"', price: "3935.00", compareAtPrice: "3935.00", available: false },
    ],
  });
  expect(
    found.variants.map(({ priceCents, compareAtCents, inStock }) => [priceCents, compareAtCents, inStock]),
  ).toEqual([
    [419_500, 469_500, true],
    [393_500, null, false],
  ]);
});

it("gives every option its own id, even when the store repeats one", () => {
  const found = product({
    variants: [
      { title: "a", sku: "x" },
      { title: "b", sku: "x" },
      { title: "c", externalId: "9", sku: "x" },
      { title: null },
    ],
  });
  expect(found.variants.map(({ externalId }) => externalId)).toEqual(["x", "x~2", "9", "default"]);
});

it("leaves out what isn't furniture and says why", () => {
  expect(normalizeProduct(raw({ title: "Hudsonia Carbon", productType: "Fabric Sample" }), defaults)).toEqual({
    skipped: "not-furniture",
  });
  expect(normalizeProduct(raw({ title: "  " }), defaults)).toEqual({ skipped: "no-title" });
  expect(normalizeProduct(raw({ url: ["javascript", "alert(1)"].join(":") }), defaults)).toEqual({
    skipped: "bad-url",
  });
});

it("reads sizes from the description, in the store's usual unit when none is given", () => {
  expect(sized("<ul><li>Overall: 84&quot;W x 36&quot;D x 32&quot;H</li></ul>")).toMatchObject({
    dimensions: { widthCm: 213.4, depthCm: 91.4, heightCm: 81.3 },
  });
  expect(sized("Width: 200 Depth: 90", "cm")).toMatchObject({
    dimensions: { widthCm: 200, depthCm: 90, heightCm: null },
  });
  expect(sized("<p>So comfy.</p>")).toMatchObject({
    dimensions: { widthCm: null, depthCm: null, heightCm: null },
  });
});

it("leaves out characters that the database can't save", () => {
  expect(product({ title: "Thatcher\0Sofa", description: `${"a".repeat(1999)}🛋 and more` })).toMatchObject({
    title: "Thatcher Sofa",
    description: "a".repeat(1999),
  });
});

it("doesn't take full grain leather for a bed size", () => {
  const { variants } = product({
    title: "Oslo Bed",
    description: 'Queen: 65"W x 88"D x 45"H',
    variants: [{ title: "Full Grain Leather / Queen" }, { title: "Full Grain Leather / King" }],
  });
  expect(variants.map(({ dimensions }) => dimensions.widthCm)).toEqual([165.1, null]);
});

it("never takes the height of a bed's base or headboard for its full height, unless the product is a base", () => {
  const parts = 'Queen: 64"W x 86"L\nHeadboard Height: 58" | 50" Twin\nBase Height: 13"';
  expect(heightOf("Chloe Bed", parts)).toBeNull();
  expect(heightOf("Chloe Bed", 'Headboard: 58" high. Base: 64"W x 86"L x 13"H')).toBeNull();
  expect(heightOf("Chloe Bed", `${parts}\nOverall Height: 58"`)).toBe(147.3);
  expect(heightOf("Adjustable Bed Base", 'Base Height: 13"')).toBe(33);
});

it("cleans pictures: no repeats at other sizes, no odd addresses, a sensible number", () => {
  const found = product({
    images: [
      "//cdn.test/a.jpg?v=1&width=500",
      "https://cdn.test/a.jpg?v=1&width=1500",
      "data:image/png;base64,AAAA",
      "https://cdn.test/b.jpg",
      ...Array.from({ length: 30 }, (_, index) => `https://cdn.test/x${index}.jpg`),
    ],
  });
  expect(found.images.slice(0, 2)).toEqual(["https://cdn.test/a.jpg?v=1&width=500", "https://cdn.test/b.jpg"]);
  expect(found.images).toHaveLength(8);
});
