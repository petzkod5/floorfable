import { queuedSchema } from "../../../services/catalog/src/model-contract.ts";
import type { Arrangement } from "../../lib/arrangement.ts";
import { runInBackground } from "../background.ts";
import { askCatalog } from "./ask-catalog.ts";
import { CatalogError } from "./catalog-error.ts";

export type Furniture = Arrangement | null | undefined;

const MOST_AT_ONCE = 100;
const MOST_REMEMBERED = 10_000;
const REMEMBERED_MS = 60 * 60 * 1000;
const SWITCHED_OFF = 404;

const askedAt = new Map<string, number>();

export function lineUpPlaced(arrangements: Furniture[]): void {
  lineUpModels(productsIn(arrangements));
}

export function lineUpModels(ids: string[]): void {
  const products = ids.filter((id) => !wasJustAsked(id));
  if (products.length > 0) {
    runInBackground(async () => askQuietly(products));
  }
}

function productsIn(arrangements: Furniture[]): string[] {
  const pieces = arrangements.flatMap((arrangement) => arrangement?.pieces ?? []);
  return [...new Set(pieces.flatMap((piece) => (piece.kind === "product" ? [piece.productId] : [])))];
}

function wasJustAsked(id: string): boolean {
  return Date.now() - (askedAt.get(id) ?? 0) < REMEMBERED_MS;
}

async function askQuietly(products: string[]): Promise<void> {
  try {
    await askFor(products);
  } catch (error) {
    if (!(error instanceof CatalogError)) {
      throw error;
    }
    if (error.status !== SWITCHED_OFF) {
      console.warn("Products that someone placed weren't lined up for 3D models.", error.message);
    }
  }
}

async function askFor(products: string[]): Promise<void> {
  const now = products.slice(0, MOST_AT_ONCE);
  await askCatalog("/v1/models/queue", queuedSchema, { products: now });
  remember(now);
  if (products.length > MOST_AT_ONCE) {
    await askFor(products.slice(MOST_AT_ONCE));
  }
}

function remember(products: string[]): void {
  if (askedAt.size + products.length > MOST_REMEMBERED) {
    askedAt.clear();
  }
  for (const id of products) {
    askedAt.set(id, Date.now());
  }
}
