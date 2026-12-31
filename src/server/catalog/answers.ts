import { z } from "zod";

import {
  categoriesSchema,
  listedProductSchema,
  productListSchema,
  productResponseSchema,
  productSchema,
  variantSchema,
} from "../../../services/catalog/src/contract.ts";

const pictureSchema = productSchema.shape.images.element.omit({ widthPx: true, heightPx: true });
const optionSchema = variantSchema.omit({ sku: true, compareAtPrice: true });
const usedParts = { images: z.array(pictureSchema).min(1), variants: z.array(optionSchema).min(1) };
const usedProductSchema = productSchema.omit({ firstSeenAt: true }).extend(usedParts);
const usedListedProductSchema = listedProductSchema.omit({ firstSeenAt: true, price: true }).extend(usedParts);

export const productAnswerSchema = productResponseSchema.extend({ product: usedProductSchema });
export const productListAnswerSchema = productListSchema.extend({ items: z.array(usedListedProductSchema) });
export const categoriesAnswerSchema = categoriesSchema.omit({ groups: true });

export type Product = z.infer<typeof usedProductSchema>;
export type ListedProduct = z.infer<typeof usedListedProductSchema>;
export type ProductVariant = z.infer<typeof optionSchema>;
export type ProductList = z.infer<typeof productListAnswerSchema>;
export type Categories = z.infer<typeof categoriesAnswerSchema>;
