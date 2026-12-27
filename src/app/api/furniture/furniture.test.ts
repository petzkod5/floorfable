import { afterEach, describe, expect, it, vi } from "vitest";

import { itemAt } from "../../../lib/item-at.ts";
import { finishBackground } from "../../../server/background.ts";
import { catalogProduct, catalogVariant } from "../../../server/catalog/product-for-tests.ts";
import { currentDatabase } from "../../../server/current-database.ts";
import { newUser, tempAccounts } from "../../../test/accounts.ts";
import { GET as getCategories } from "./categories/route.ts";
import { GET as getProduct } from "./product/route.ts";
import { GET as search } from "./route.ts";

tempAccounts();

const ADDRESS = "http://localhost/api/furniture";
const UNREACHABLE = "The furniture stores can't be reached right now. Try again in a few minutes.";
const listed = {
  ...catalogProduct,
  price: { min: 1000, max: 1000, currency: "USD" },
  matchingVariantIds: [catalogVariant.id],
};

function stubCatalog() {
  const fetch = vi.fn<(url: URL) => Promise<Response>>();
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

function answerWith(body: unknown) {
  return stubCatalog().mockResolvedValue(Response.json(body));
}

async function searchFor(filters: string, headers: Record<string, string>): Promise<[number, unknown]> {
  const response = await search(new Request(`${ADDRESS}?${filters}`, { headers }));
  return [response.status, await response.json()];
}

describe("browsing store furniture", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("asks the catalog nothing for someone who isn't signed in", async () => {
    const fetch = answerWith({});
    const request = new Request(`${ADDRESS}?id=shop:a`);
    const responses = await Promise.all([search, getProduct, getCategories].map(async (get) => get(request)));

    expect(responses.map(({ status }) => status)).toStrictEqual([401, 401, 401]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("finds pieces that stand on the floor, a page at a time, and leaves out what a home couldn't save", async () => {
    const person = await newUser("shopper@example.com");
    const tooWide = { ...catalogVariant, sceneSize: { x: 21, y: 1, z: 1 } };
    const items = [listed, { ...listed, id: "shop:wide", variants: [tooWide] }];
    const fetch = answerWith({ items, total: 60, limit: 24, offset: 24 });
    const [status, page] = await searchFor("room=living,other&category=sofa&maxWidth=220.5&start=24", person);

    expect(status).toBe(200);
    expect(page).toMatchObject({
      products: [{ id: "shop:a/1", store: "Shop", options: [{ size: { width: 2.134, depth: 0.914, height: 0.813 } }] }],
      total: 60,
      next: 48,
    });
    expect(Object.fromEntries(itemAt(itemAt(fetch.mock.calls, 0), 0).searchParams)).toStrictEqual({
      room: "living,other",
      category: "sofa",
      maxWidth: "220.5",
      mounting: "floor",
      limit: "24",
      offset: "24",
    });
  });

  it("is noted once a day, and so is the visit", async () => {
    const person = await newUser("regular@example.com");
    const database = currentDatabase();
    await database.deleteFrom("usage_events").execute();
    await database
      .updateTable("users")
      .set({ last_seen_at: null })
      .where("email", "=", "regular@example.com")
      .execute();
    const nothing = { items: [], total: 0, limit: 24, offset: 0 };
    answerWith(nothing);
    const [first] = await searchFor("q=sofa", person);
    answerWith(nothing);
    const [second] = await searchFor("q=sofa bed", person);
    await finishBackground();
    const events = await database.selectFrom("usage_events").select(["name", "details"]).orderBy("name").execute();

    expect([first, second]).toStrictEqual([200, 200]);
    expect(events).toStrictEqual([
      { name: "stores-browsed", details: {} },
      { name: "visited", details: {} },
    ]);
  });

  it("refuses filters it doesn't know without asking the catalog, and gives an empty page when nothing matches", async () => {
    const person = await newUser("picky@example.com");
    const fetch = answerWith({ items: [], total: 0, limit: 24, offset: 0 });
    const bad = ["minPrice=-1", "room=attic", "mounting=wall", "start=99999"];
    const refused = await Promise.all(bad.map(async (filters) => searchFor(filters, person)));

    expect(refused.map(([status]) => status)).toStrictEqual([400, 400, 400, 400]);
    expect(fetch).not.toHaveBeenCalled();
    await expect(searchFor("q=throne", person)).resolves.toStrictEqual([200, { products: [], total: 0, next: null }]);
  });

  it("says the stores can't be reached when the catalog is late or answers in an unknown form", async () => {
    vi.spyOn(console, "error").mockReturnValue();
    const person = await newUser("waiting@example.com");
    stubCatalog().mockRejectedValue(new DOMException("Too late", "TimeoutError"));
    const late = await searchFor("", person);
    answerWith({ things: [] });
    const strange = await searchFor("", person);

    expect([late, strange]).toStrictEqual([
      [503, { error: UNREACHABLE }],
      [503, { error: UNREACHABLE }],
    ]);
  });

  it("still tells about a product that is no longer sold", async () => {
    const person = await newUser("owner@example.com");
    answerWith({ product: { ...catalogProduct, status: "delisted" } });
    const response = await getProduct(new Request(`${ADDRESS}/product?id=shop:a/1`, { headers: person }));

    await expect(response.json()).resolves.toMatchObject({ product: { id: "shop:a/1", isSold: false } });
  });
});
