import type { Product, ProductVariant } from "../../../services/catalog/src/contract.ts";
import type { ModelFile, ReadyModel } from "../../lib/store-models.ts";
import { pictureOrigin } from "../content-policy.ts";
import { CatalogError } from "./catalog-error.ts";
import { findFurniture } from "./client.ts";
import { lineUpModels } from "./line-up-models.ts";
import { readModelFile } from "./read-model-file.ts";

type PublishedModel = Extract<NonNullable<ProductVariant["model"]>, { status: "ready" }>;
type Published = { model: PublishedModel; sceneSize: ProductVariant["sceneSize"] };

const PUBLISHED_FILE = /^\/(?:[\w.-]+\/)*models\/[a-z0-9-]+\/(?<name>[0-9a-f]{64})\.(?<ending>glb|webp)$/u;
const ENDINGS = { shape: "glb", texture: "webp" };

export async function findReadyModels(products: string[]): Promise<ReadyModel[]> {
  const ids = [...new Set(products)];
  const found = await Promise.all(ids.map(async (id) => ({ id, product: await findProduct(id) })));
  lineUpModels(found.filter(({ product }) => hasNeverHadModel(product)).map(({ id }) => id));
  return found.flatMap(({ id, product }) => readyModelOf(id, publishedIn(product)) ?? []);
}

export async function openModelFile({ product, file, name }: ModelFile): Promise<Uint8Array<ArrayBuffer> | null> {
  const published = publishedIn(await findProduct(product));
  const address = published && addressOf(published.model, file);
  return address && nameIn(address, file) === name ? readModelFile(address, file) : null;
}

function hasNeverHadModel(product: Product | null): boolean {
  return product !== null && product.variants.every(({ model }) => model?.status === "none");
}

function readyModelOf(id: string, published: Published | null): ReadyModel | null {
  if (!published) {
    return null;
  }
  const { model, sceneSize } = published;
  const shape = nameIn(addressOf(model, "shape"), "shape");
  const texture = nameIn(addressOf(model, "texture"), "texture");
  const size = {
    width: sceneSize.x / model.scale.x,
    height: sceneSize.y / model.scale.y,
    depth: sceneSize.z / model.scale.z,
  };
  return shape === null || texture === null ? null : { product: id, shape, texture, size };
}

async function findProduct(id: string): Promise<Product | null> {
  try {
    return await findFurniture(id);
  } catch (error) {
    if (error instanceof CatalogError && error.status === 400) {
      return null;
    }
    throw error;
  }
}

function publishedIn(product: Product | null): Published | null {
  for (const { model, sceneSize } of product?.variants ?? []) {
    if (model?.status === "ready") {
      return { model, sceneSize };
    }
  }
  return null;
}

function addressOf({ shapeUrl, textureUrl }: PublishedModel, file: ModelFile["file"]): URL {
  return new URL(file === "shape" ? shapeUrl : textureUrl);
}

function nameIn({ origin, pathname, search }: URL, file: ModelFile["file"]): string | null {
  const { name, ending } = PUBLISHED_FILE.exec(pathname)?.groups ?? {};
  const isPublished = origin === pictureOrigin() && search === "" && ending === ENDINGS[file];
  return isPublished ? (name ?? null) : null;
}
