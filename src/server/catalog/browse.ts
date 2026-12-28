import type { ListedProduct, Product, ProductVariant } from "../../../services/catalog/src/contract.ts";
import { PAGE_OF_PRODUCTS, storeProductSchema } from "../../lib/store-furniture.ts";
import type {
  FurnitureSearch,
  StoreCategories,
  StoreOption,
  StorePage,
  StoreProduct,
} from "../../lib/store-furniture.ts";
import { fail } from "../requests.ts";
import { CatalogError } from "./catalog-error.ts";
import { findFurniture, listFurnitureCategories, searchFurniture } from "./client.ts";

const FARTHEST_START = 10_000;

export async function browseFurniture({ start = 0, ...filters }: FurnitureSearch): Promise<StorePage> {
  const { items, total } = await searchFurniture({
    ...filters,
    category: filters.category === undefined ? undefined : [filters.category],
    mounting: ["floor"],
    limit: PAGE_OF_PRODUCTS,
    offset: start,
  });
  const next = start + PAGE_OF_PRODUCTS;
  const hasMore = items.length > 0 && next < total && next <= FARTHEST_START;
  return { products: items.flatMap((item) => toStoreProducts(item)), total, next: hasMore ? next : null };
}

export async function findStoreProduct(id: string): Promise<StoreProduct | null> {
  const product = await findFurniture(id);
  return (product && toStoreProducts({ ...product, matchingVariantIds: [] })[0]) ?? null;
}

export async function listStoreCategories(): Promise<StoreCategories> {
  const { categories } = await listFurnitureCategories();
  return {
    categories: categories.filter(({ count }) => count > 0).map(({ slug, label, rooms }) => ({ slug, label, rooms })),
  };
}

export function explainCatalogFailure(error: unknown): Response {
  if (error instanceof CatalogError && error.status === 400) {
    return fail(400, "Those filters weren't understood. Change them and try again.");
  }
  console.error(error);
  return fail(503, "The furniture stores can't be reached right now. Try again in a few minutes.");
}

function toStoreProducts(product: Product & Pick<ListedProduct, "matchingVariantIds">): StoreProduct[] {
  const { id, title, source, url, category, description, images, status, variants, matchingVariantIds } = product;
  const { success, data } = storeProductSchema.safeParse({
    id,
    title,
    store: nameOfStore(source),
    url,
    category: category.slug,
    description,
    pictures: images.map((image) => ({ full: image.url, small: image.thumbnailUrl })),
    isSold: status === "available",
    options: variants.map((variant) => toStoreOption(variant)),
    matching: matchingVariantIds,
  });
  return success ? [data] : [];
}

function toStoreOption(variant: ProductVariant): StoreOption {
  const { id, title, price, currency, inStock, discontinued, sceneSize } = variant;
  const size = { width: sceneSize.x, height: sceneSize.y, depth: sceneSize.z };
  return { id, title, price, currency, isInStock: inStock, isSold: !discontinued, size };
}

export function nameOfStore(source: string): string {
  return source
    .split("-")
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
    .join(" ");
}
