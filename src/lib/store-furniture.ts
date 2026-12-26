import { z } from "zod";

import { catalogIdSchema, categorySlugSchema, productTitleSchema, sizeSchema } from "./arrangement.ts";
import { roomKindSchema } from "./plan/schema.ts";

export const PAGE_OF_PRODUCTS = 24;

const MAX_START = 10_000;
const MOST_WORDS = 100;

const amountSchema = z
  .string()
  .regex(/^\d{1,7}(?:\.\d{1,2})?$/u, "Use a positive number in the filters.")
  .transform(Number);

export const furnitureSearchSchema = z
  .strictObject({
    q: z.string().trim().min(1).max(MOST_WORDS, `Search for ${MOST_WORDS} characters or fewer.`),
    room: z
      .string()
      .transform((kinds) => kinds.split(","))
      .pipe(z.array(roomKindSchema).min(1)),
    category: categorySlugSchema.regex(/^[a-z-]+$/u),
    minPrice: amountSchema,
    maxPrice: amountSchema,
    maxWidth: amountSchema,
    maxDepth: amountSchema,
    inStock: z.literal("true").transform(() => true),
    start: z
      .string()
      .regex(/^\d{1,5}$/u)
      .transform(Number)
      .pipe(z.number().max(MAX_START)),
  })
  .partial();

const webAddressSchema = z.url({ protocol: /^https?$/u });

const storeOptionSchema = z.object({
  id: catalogIdSchema,
  title: z.string().nullable(),
  price: z.number().nullable(),
  currency: z.string().regex(/^[A-Z]{3}$/iu),
  isInStock: z.boolean(),
  isSold: z.boolean(),
  size: sizeSchema,
});

export const storeProductSchema = z.object({
  id: catalogIdSchema,
  title: productTitleSchema,
  store: z.string(),
  url: webAddressSchema,
  category: categorySlugSchema,
  description: z.string(),
  pictures: z.array(z.object({ full: webAddressSchema, small: webAddressSchema })),
  isSold: z.boolean(),
  options: z.array(storeOptionSchema).min(1),
  matching: z.array(z.string()),
});

export const storePageSchema = z.object({
  products: z.array(storeProductSchema),
  total: z.number(),
  next: z.number().nullable(),
});
export const storeProductReplySchema = z.object({ product: storeProductSchema });

const storeCategorySchema = z.object({
  slug: categorySlugSchema,
  label: z.string(),
  rooms: z.array(z.string()),
});
export const storeCategoriesSchema = z.object({ categories: z.array(storeCategorySchema) });

export type FurnitureSearch = z.infer<typeof furnitureSearchSchema>;
export type StoreOption = z.infer<typeof storeOptionSchema>;
export type StoreProduct = z.infer<typeof storeProductSchema>;
export type StorePage = z.infer<typeof storePageSchema>;
export type StoreCategories = z.infer<typeof storeCategoriesSchema>;
export type StoreCategory = StoreCategories["categories"][number];

export function matchingOptions({ options, matching }: StoreProduct): StoreOption[] {
  const found = options.filter(({ id }) => matching.includes(id));
  return found.length > 0 ? found : options;
}

export function formatPrice({ price, currency }: Pick<StoreOption, "price" | "currency">): string {
  return price === null
    ? "No price shown"
    : new Intl.NumberFormat("en-US", { style: "currency", currency, trailingZeroDisplay: "stripIfInteger" }).format(
        price,
      );
}

export function describePrices(options: StoreOption[]): string {
  const priced = options.filter(({ price }) => price !== null);
  const [cheapest] = priced.toSorted((one, other) => (one.price ?? 0) - (other.price ?? 0));
  if (!cheapest) {
    return "No price shown";
  }
  const isRange = priced.some(({ price }) => price !== cheapest.price);
  return `${isRange ? "From " : ""}${formatPrice(cheapest)}`;
}

export function isStillSold({ isSold, options }: StoreProduct, optionId: string): boolean {
  return isSold && options.some((option) => option.id === optionId && option.isSold);
}
