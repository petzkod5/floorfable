import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ModelFile } from "../../../../lib/store-models.ts";
import { finishBackground } from "../../../../server/background.ts";
import { catalogProduct, catalogVariant } from "../../../../server/catalog/product-for-tests.ts";
import { newUser, tempAccounts } from "../../../../test/accounts.ts";
import { arrangement } from "../../../../test/arrangements.ts";
import { change, save } from "../../../../test/fables.ts";
import { GET as openFile } from "./file/route.ts";
import { POST as findModels } from "./route.ts";

tempAccounts();

const ADDRESS = "http://localhost/api/furniture/models";
const PICTURES = "https://pictures.test/catalog";
const SHAPE = "a".repeat(64);
const TEXTURE = "b".repeat(64);
const PRODUCT = catalogProduct.id;
const webp = Buffer.from("RIFF\u0004\0\0\0WEBP", "latin1");
const published = {
  status: "ready",
  shapeUrl: `${PICTURES}/models/shop/${SHAPE}.glb`,
  textureUrl: `${PICTURES}/models/shop/${TEXTURE}.webp`,
  scale: { x: 2, y: 1, z: 1 },
};

function serve(model: object, file: () => Response = () => new Response(webp)) {
  const answer = (address: string | URL | Request): Response => {
    const { origin, pathname } = new URL(address instanceof Request ? address.url : address);
    if (origin === new URL(PICTURES).origin) {
      return file();
    }
    return pathname === "/v1/models/queue"
      ? Response.json({ queued: 1 })
      : Response.json({ product: { ...catalogProduct, variants: [{ ...catalogVariant, model }] } });
  };
  const fetch = vi.fn<(address: string | URL | Request, init?: RequestInit) => Promise<Response>>();
  fetch.mockImplementation(async (address) => {
    await Promise.resolve();
    return answer(address);
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

async function open(headers: Record<string, string>, wanted: Partial<ModelFile> = {}): Promise<Response> {
  const query = new URLSearchParams({ product: PRODUCT, file: "texture", name: TEXTURE, ...wanted });
  return openFile(new Request(`${ADDRESS}/file?${query.toString()}`, { headers }));
}

async function find(headers: Record<string, string>): Promise<Response> {
  return findModels(new Request(ADDRESS, { method: "POST", headers, body: JSON.stringify({ products: [PRODUCT] }) }));
}

describe("the 3D models of store products", () => {
  beforeEach(() => {
    vi.stubEnv("CATALOG_PICTURES_URL", PICTURES);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("are kept from someone who isn't signed in, without asking the catalog", async () => {
    const fetch = serve(published);
    const answers = await Promise.all([find({}), open({})]);

    expect(answers.map(({ status }) => status)).toStrictEqual([401, 401]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("come with the size of their file, and are passed on under the names the catalog published", async () => {
    const person = await newUser("models@example.com");
    serve(published);
    const found = await find(person);
    const file = await open(person);

    await expect(found.json()).resolves.toStrictEqual({
      models: [
        { product: PRODUCT, shape: SHAPE, texture: TEXTURE, size: { width: 1.067, height: 0.813, depth: 0.914 } },
      ],
    });
    expect([file.status, file.headers.get("content-type")]).toStrictEqual([200, "image/webp"]);
  });

  it("never lead to an address or a file that the catalog didn't publish", async () => {
    const person = await newUser("sneaky@example.com");
    const elsewhere = { ...published, textureUrl: `https://inside.test/models/shop/${TEXTURE}.webp` };
    const draft = { ...published, textureUrl: `${PICTURES}/drafts/shop/${TEXTURE}.webp` };
    const refused = async (model: object, wanted?: Partial<ModelFile>): Promise<void> => {
      const fetch = serve(model);
      const { status } = await open(person, wanted);

      expect([status, fetch.mock.calls.length]).toStrictEqual([404, 1]);
    };
    await refused(elsewhere);
    await refused(draft);
    await refused({ status: "queued" });
    await refused(published, { name: SHAPE });
  });

  it("are refused when a file is too large or of another kind", async () => {
    vi.spyOn(console, "error").mockReturnValue();
    const person = await newUser("large@example.com");
    serve(published, () => new Response(Buffer.concat([webp, Buffer.alloc(2 * 1024 * 1024)])));
    const large = await open(person);
    serve(published, () => new Response("<html></html>"));
    const page = await open(person);

    expect([large.status, page.status]).toStrictEqual([503, 503]);
  });

  it("are asked for once when a home with a product is saved, and saving works while the catalog is down", async () => {
    vi.spyOn(console, "warn").mockReturnValue();
    const person = await newUser("placer@example.com");
    const down = serve(published).mockRejectedValue(new TypeError("fetch failed"));
    const id = await save(person, { arrangement });
    await finishBackground();
    const fetch = serve(published);
    await change(person, id, { floors: [{ storey: 0, arrangement }] });
    await finishBackground();
    await save(person, { arrangement });
    await finishBackground();

    expect(down).toHaveBeenCalledOnce();
    expect(fetch.mock.calls.map(([, init]) => init?.body)).toStrictEqual([
      JSON.stringify({ products: ["burrow:bookshelf"] }),
    ]);
  });
});
