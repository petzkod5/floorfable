import { z } from "zod";

import { foundHomeSchema } from "./floors.ts";
import { rawPlanSchema } from "./plan/schema.ts";

export const findFloorsReplySchema = foundHomeSchema;

export const readPlanReplySchema = z.object({
  plan: rawPlanSchema,
  image: z.object({ width: z.number(), height: z.number() }),
});

const refusalSchema = z.enum(["outdated", "full", "gone"]);

export const errorReplySchema = z.object({
  error: z.string(),
  reason: refusalSchema.optional(),
});

export type FindFloorsReply = z.infer<typeof findFloorsReplySchema>;
export type ReadPlanReply = z.infer<typeof readPlanReplySchema>;
export type Refusal = z.infer<typeof refusalSchema>;
export type ErrorReply = z.infer<typeof errorReplySchema>;
