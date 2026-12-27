import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

import { afterAll, beforeAll, vi } from "vitest";

import type { ListedProduct } from "../../services/catalog/src/contract.ts";
import { catalogProduct, catalogVariant } from "../server/catalog/product-for-tests.ts";

type Ware = { name: string; category: string; price: number; sides: [width: number, depth: number, height: number] };
type FakeCatalog = { wares: Ware[]; isDown: boolean };

const CM = 100;

export function fakeCatalog(wares: Ware[]): FakeCatalog {
  const catalog = { wares, isDown: false };
  const service = createServer(({ url = "" }, response) => {
    const { pathname, searchParams } = new URL(url, "http://catalog.test");
    response.writeHead(catalog.isDown ? 500 : 200, { "content-type": "application/json" });
    response.end(JSON.stringify(pathname === "/v1/categories" ? categoriesOf(catalog) : search(catalog, searchParams)));
  });

  beforeAll(async () => {
    service.listen(0, "127.0.0.1");
    await once(service, "listening");
    vi.stubEnv("CATALOG_API_URL", `http://127.0.0.1:${portOf(service.address())}`);
  });

  afterAll(() => {
    service.close();
  });

  return catalog;
}

function categoriesOf({ wares }: FakeCatalog): object {
  const slugs = [...new Set(wares.map(({ category }) => category))];
  return { groups: [], categories: slugs.map((slug) => ({ slug, label: slug, group: "all", rooms: [], count: 1 })) };
}

function search({ wares }: FakeCatalog, filters: URLSearchParams): object {
  const most = Number(filters.get("maxPrice") ?? Infinity);
  const words = filters.get("q") ?? "";
  const items = wares
    .filter(({ category }) => category === filters.get("category"))
    .filter(({ name, price }) => price <= most && name.includes(words))
    .map((ware) => listed(ware));
  return { items, total: items.length, limit: items.length, offset: 0 };
}

function listed({ name, category, price, sides: [width, depth, height] }: Ware): ListedProduct {
  const id = `shop:${name}`;
  const variant = {
    ...catalogVariant,
    id: `${id}:1`,
    price,
    sceneSize: { x: width / CM, y: height / CM, z: depth / CM },
  };
  return {
    ...catalogProduct,
    id,
    title: name,
    status: "available",
    mounting: "floor",
    category: { slug: category, label: category, group: "all", rooms: [] },
    variants: [variant],
    price: { min: price, max: price, currency: "USD" },
    matchingVariantIds: [variant.id],
  };
}

function portOf(address: AddressInfo | string | null): number {
  if (address === null || typeof address === "string") {
    throw new Error("The fake catalog isn't listening on a port.");
  }
  return address.port;
}
