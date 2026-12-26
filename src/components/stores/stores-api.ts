import { storeCategoriesSchema, storePageSchema, storeProductReplySchema } from "../../lib/store-furniture.ts";
import type { StoreCategory, StorePage, StoreProduct } from "../../lib/store-furniture.ts";
import { AppError } from "../app-error.ts";
import { RefusedError } from "../refused-error.ts";
import { request } from "../request.ts";

const PATIENCE_MS = 30_000;
const UNKNOWN_PRODUCT = 404;

export async function requestStorePage(search: string, start: number, signal: AbortSignal): Promise<StorePage> {
  const asked = new URLSearchParams(search);
  asked.set("start", String(start));
  return storePageSchema.parse(await ask(`/api/furniture?${asked.toString()}`, signal));
}

export async function requestStoreCategories(signal: AbortSignal): Promise<StoreCategory[]> {
  return storeCategoriesSchema.parse(await ask("/api/furniture/categories", signal)).categories;
}

export async function requestStoreProduct(id: string, signal: AbortSignal): Promise<StoreProduct | null> {
  try {
    const reply = await ask(`/api/furniture/product?${new URLSearchParams({ id }).toString()}`, signal);
    return storeProductReplySchema.parse(reply).product;
  } catch (error) {
    if (error instanceof RefusedError && error.status === UNKNOWN_PRODUCT) {
      return null;
    }
    throw error;
  }
}

export function explainStoreProblem(error: unknown): string {
  if (error instanceof AppError) {
    return error.message;
  }
  console.error(error);
  return "The stores gave an answer the app doesn't understand. Try again later.";
}

async function ask(url: string, signal: AbortSignal): Promise<unknown> {
  return request(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(PATIENCE_MS)]) });
}
