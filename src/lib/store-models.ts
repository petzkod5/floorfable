import { z } from "zod";

import { catalogIdSchema, sizeSchema } from "./arrangement.ts";

export const MOST_MODELS_ASKED = 20;

const fileNameSchema = z.string().regex(/^[0-9a-f]{64}$/u);

export const modelsWantedSchema = z.strictObject({
  products: z.array(catalogIdSchema).min(1).max(MOST_MODELS_ASKED),
});

const readyModelSchema = z.object({
  product: catalogIdSchema,
  shape: fileNameSchema,
  texture: fileNameSchema,
  size: sizeSchema,
});

export const readyModelsSchema = z.object({ models: z.array(readyModelSchema) });

export const modelFileSchema = z.strictObject({
  product: catalogIdSchema,
  file: z.enum(["shape", "texture"]),
  name: fileNameSchema,
});

export type ReadyModel = z.infer<typeof readyModelSchema>;
export type ModelFile = z.infer<typeof modelFileSchema>;
