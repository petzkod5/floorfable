import { z } from "zod";

import { arrangementSchema, productPieceSchema } from "../arrangement.ts";
import { idSchema } from "../id.ts";
import { savedPlanSchema } from "../plan/saved-plan.ts";
import { tasteSchema } from "./taste.ts";

export const USUAL_CURRENCY = "USD";

export const designProblemSchema = z.enum([
  "busy",
  "unreachable",
  "spend-limit",
  "misconfigured",
  "declined",
  "too-detailed",
  "bad-answer",
  "signed-out",
  "interrupted",
  "catalog-down",
  "budget-too-small",
  "nothing-suitable",
  "nothing-fits",
  "price-limit",
  "fable-gone",
]);
export const designStepSchema = z.enum(["planning", "searching", "arranging", "correcting"]);

const roomPlaceSchema = z.object({ storey: z.int(), room: z.int().min(0) });
const scopeSchema = z.object({ room: roomPlaceSchema.nullable(), startOver: z.boolean() });

export const newDesignSchema = scopeSchema.extend({ id: idSchema, fable: idSchema });

export const designOrderSchema = scopeSchema.extend({
  floors: z.array(
    z.object({
      name: z.string(),
      storey: z.int(),
      plan: savedPlanSchema,
      arrangement: arrangementSchema.nullable(),
    }),
  ),
  taste: tasteSchema,
});

const designedPieceSchema = roomPlaceSchema.extend({
  piece: productPieceSchema,
  price: z.number().positive(),
  reason: z.string(),
});

export const missingSchema = z.object({
  room: z.string(),
  what: z.string(),
  why: z.enum(["too-expensive", "not-found", "no-room", "over-budget", "left-out"]),
});

export const designSchema = scopeSchema.extend({
  summary: z.string(),
  pieces: z.array(designedPieceSchema),
  missing: z.array(missingSchema),
  total: z.number(),
  currency: z.string(),
  taste: tasteSchema,
});

export const designStateSchema = z.object({
  state: z.enum(["waiting", "asking", "done", "failed"]),
  step: designStepSchema.nullable(),
  problem: designProblemSchema.nullable(),
  design: designSchema.nullable(),
  isPaused: z.boolean(),
});

export type DesignProblem = z.infer<typeof designProblemSchema>;
export type DesignStep = z.infer<typeof designStepSchema>;
export type RoomPlace = z.infer<typeof roomPlaceSchema>;
export type DesignScope = z.infer<typeof scopeSchema>;
export type NewDesign = z.infer<typeof newDesignSchema>;
export type DesignOrder = z.infer<typeof designOrderSchema>;
export type DesignedPiece = z.infer<typeof designedPieceSchema>;
export type Missing = z.infer<typeof missingSchema>;
export type Design = z.infer<typeof designSchema>;
export type DesignState = z.infer<typeof designStateSchema>;
