import type { Mounting } from "../../../services/catalog/src/contract.ts";
import { categoriesAnswerSchema, productAnswerSchema, productListAnswerSchema } from "./answers.ts";
import type { Categories, Product, ProductList } from "./answers.ts";
import { askCatalog } from "./ask-catalog.ts";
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

export async function searchFurniture(search: FurnitureSearch = {}): Promise<ProductList> {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(search)) {
    if (value !== undefined) {
      query.set(name, String(value));
    }
  }
  return askCatalog(`/v1/products?${query.toString()}`, productListAnswerSchema);
}

export async function findFurniture(id: string): Promise<Product | null> {
  try {
    const { product } = await askCatalog(`/v1/products/${encodeURIComponent(id)}`, productAnswerSchema);
    return product;
  } catch (error) {
    if (error instanceof CatalogError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function listFurnitureCategories(): Promise<Categories> {
  return askCatalog("/v1/categories", categoriesAnswerSchema);
}
