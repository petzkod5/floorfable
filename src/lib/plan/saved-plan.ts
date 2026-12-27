import { z } from "zod";

import { pixelSchema, rawPlanSchema } from "./schema.ts";

const fixedSchema = z.object({
  center: pixelSchema,
  metersPerPixel: z.number().positive(),
  source: z.enum(["measured", "estimated"]),
  place: z.object({ x: z.number(), z: z.number() }),
  isRedrawn: z.boolean(),
});

export const savedPlanSchema = rawPlanSchema.extend({ fixed: fixedSchema.exactOptional() });

export type Fixed = z.infer<typeof fixedSchema>;
export type SavedPlan = z.infer<typeof savedPlanSchema>;
