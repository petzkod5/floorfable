import { z } from "zod";

import { MAX_PAGES } from "./floors.ts";
import { idSchema } from "./id.ts";

export const readPlanRequestSchema = z.object({
  picture: idSchema,
  fable: z.string().nullable(),
  again: z.boolean(),
});

export const findFloorsRequestSchema = z.object({
  pages: z
    .array(idSchema)
    .min(1, "Choose a floor plan to upload.")
    .max(MAX_PAGES, `Only ${MAX_PAGES} pages can be searched at a time.`),
});
