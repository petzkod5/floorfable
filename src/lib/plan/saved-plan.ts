import { z } from "zod";

import { pixelSchema, rawPlanSchema } from "./schema.ts";

const fixedSchema = z.object({
  center: pixelSchema,
  metersPerPixel: z.number().positive(),
  source: z.enum(["measured", "estimated"]),
  place: z.object({ x: z.number(), z: z.number() }),
  isRedrawn: z.boolean(),
});

const wallChoiceSchema = z.enum(["line", "side", "thickness"]);
const savedWallSchema = rawPlanSchema.shape.walls.element.extend({
  byHand: z.array(wallChoiceSchema).max(wallChoiceSchema.options.length).exactOptional(),
});

const savedOpeningSchema = rawPlanSchema.shape.openings.element.extend({ isFront: z.literal(true).exactOptional() });

export const savedPlanSchema = rawPlanSchema.extend({
  walls: z.array(savedWallSchema),
  openings: z.array(savedOpeningSchema),
  fixed: fixedSchema.exactOptional(),
});

export type Fixed = z.infer<typeof fixedSchema>;
export type WallChoice = z.infer<typeof wallChoiceSchema>;
export type SavedPlan = z.infer<typeof savedPlanSchema>;
