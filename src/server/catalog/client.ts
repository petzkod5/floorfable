import type { z } from "zod";

import { errorSchema } from "../../../services/catalog/src/contract.ts";
import type { Mounting } from "../../../services/catalog/src/contract.ts";
import { hasText } from "../../lib/has-text.ts";
import { findSetting } from "../env.ts";
import { categoriesAnswerSchema, productAnswerSchema, productListAnswerSchema } from "./answers.ts";
import type { Categories, Product, ProductList } from "./answers.ts";
import { CatalogError } from "./catalog-error.ts";

type FurnitureSearch = {
  category?: string[] | undefined;
  group?: string[];
  room?: string[] | undefined;
  source?: string[];
  mounting?: Mounting[];
  q?: string | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
  maxWidth?: number | undefined;
  maxDepth?: number | undefined;
  maxHeight?: number;
  inStock?: boolean | undefined;
  currency?: string;
  sort?: "relevance" | "newest" | "price_asc" | "price_desc" | "name";
  limit?: number;
  offset?: number;
};

const LOCAL_SERVICE = "http://127.0.0.1:4100";
const TIMEOUT_MS = 5000;

export async function searchFurniture(search: FurnitureSearch = {}): Promise<ProductList> {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(search)) {
    if (value !== undefined) {
      query.set(name, String(value));
    }
  }
  return ask(`/v1/products?${query.toString()}`, productListAnswerSchema);
}

export async function findFurniture(id: string): Promise<Product | null> {
  try {
    const { product } = await ask(`/v1/products/${encodeURIComponent(id)}`, productAnswerSchema);
    return product;
  } catch (error) {
    if (error instanceof CatalogError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function listFurnitureCategories(): Promise<Categories> {
  return ask("/v1/categories", categoriesAnswerSchema);
}

async function ask<Answer>(path: string, schema: z.ZodType<Answer>): Promise<Answer> {
  const { response, body } = await request(path);
  if (!response.ok) {
    const problem = errorSchema.safeParse(body);
    const reason = problem.success ? problem.data.error : `The furniture catalog answered ${response.status}`;
    throw new CatalogError(reason, response.status);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new CatalogError("The furniture catalog answered in a form this version of the app doesn't know.", null);
  }
  return parsed.data;
}

async function request(path: string): Promise<{ response: Response; body: unknown }> {
  const token = findSetting("CATALOG_API_TOKEN");
  try {
    const response = await fetch(new URL(path, findSetting("CATALOG_API_URL") ?? LOCAL_SERVICE), {
      headers: hasText(token) ? { authorization: `Bearer ${token}` } : {},
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body: unknown = await response.json();
    return { response, body };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new CatalogError(`The furniture catalog couldn't be reached: ${reason}`, null);
  }
}
