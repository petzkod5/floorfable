import { expect, it } from "vitest";

import { fakeHttp, httpFailure } from "../../test/support/fake-http.ts";
import type { FakeHttp, Reply } from "../../test/support/fake-http.ts";
import { recordingLog } from "../../test/support/logs.ts";
import { makeSource, shopifyPage, shopifyProduct } from "../../test/support/make.ts";
import { readAll } from "../../test/support/read-all.ts";
import type { AllRead } from "../../test/support/read-all.ts";
import type { RawProduct } from "../types.ts";
import { shopify } from "./shopify.ts";

function shopWith(...pages: readonly Reply[]): FakeHttp {
  const routes = pages.map((reply, index): [string, Reply] => [
    `https://shop.test/products.json?limit=250&page=${index + 1}`,
    reply,
  ]);
  return fakeHttp(Object.fromEntries(routes));
}

async function read(http: FakeHttp, log = recordingLog()): Promise<AllRead> {
  return readAll(shopify({ source: makeSource(), http, log }));
}

it("reads every page of the product list", async () => {
  const http = shopWith(shopifyPage(250), shopifyPage(2));
  const { found } = await read(http);
  expect(found).toHaveLength(252);
  expect(http.requests).toHaveLength(2);
});

it("carries over prices, options, pictures in order and the store's product type", async () => {
  const product = shopifyProduct(99, {
    handle: "thatcher-sofa",
    variants: [{ title: 'Sofa 72"', sku: "x", price: "3935.00", compare_at_price: "4400.00", available: true }],
    images: [
      { src: "https://cdn.test/second.jpg", position: 2 },
      { src: "https://cdn.test/first.jpg", position: 1 },
    ],
  });
  const { found } = await read(shopWith(JSON.stringify({ products: [product] })));
  expect(found).toMatchObject([
    {
      externalId: "99",
      url: "https://shop.test/products/thatcher-sofa",
      title: "Thatcher Sofa",
      brand: "Shop",
      productType: "Sofa",
      images: ["https://cdn.test/first.jpg", "https://cdn.test/second.jpg"],
      variants: [{ title: 'Sofa 72"', sku: "x", price: "3935.00", compareAtPrice: "4400.00", available: true }],
    },
  ]);
});

it("skips products that are missing basics, and takes nothing as gone when one had no id", async () => {
  const log = recordingLog();
  const products = [shopifyProduct(1), { id: 5 }, "nonsense", shopifyProduct(2)];
  const { found, report } = await read(shopWith(JSON.stringify({ products })), log);
  expect(found).toHaveLength(2);
  expect(report).toMatchObject({ complete: false, stillListed: ["5"] });
  expect(log.lines.join("\n")).toContain("skipped 2 products");
});

it("leaves out characters that the database can't save from ids and addresses, too", async () => {
  const variants = [{ id: "v\0", sku: "s\uD83D", price: "1.00" }];
  const product = shopifyProduct(1, {
    id: "9\0",
    handle: "oslo\0",
    variants,
    images: [{ src: "https://cdn.test/a\uD83D.jpg" }],
  });
  const { found } = await read(shopWith(JSON.stringify({ products: [product] })));
  expect(found).toMatchObject([
    {
      externalId: "9",
      url: "https://shop.test/products/oslo",
      images: ["https://cdn.test/a.jpg"],
      variants: [{ externalId: "v", sku: "s" }],
    },
  ]);
});

it("lets a failure partway through reach the caller", async () => {
  const seen: RawProduct[] = [];
  const http = shopWith(shopifyPage(250), httpFailure(503));
  const products = shopify({ source: makeSource(), http, log: recordingLog() });
  await expect(readAll(products, seen)).rejects.toThrow(/503/u);
  expect(seen).toHaveLength(250);
});
