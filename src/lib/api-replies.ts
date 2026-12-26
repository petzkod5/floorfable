import { z } from "zod";

import { foundHomeSchema } from "./floors.ts";
import { idSchema } from "./id.ts";
import { rawPlanSchema } from "./plan/schema.ts";

export const findFloorsReplySchema = foundHomeSchema;

export const uploadReplySchema = z.object({ id: idSchema });

export const readPlanReplySchema = z.object({
  plan: rawPlanSchema,
  picture: z.object({ id: idSchema, width: z.number(), height: z.number() }),
});

const refusalSchema = z.enum(["outdated", "full", "gone"]);

export const errorReplySchema = z.object({
  error: z.string(),
  reason: refusalSchema.optional(),
});

export type UploadReply = z.infer<typeof uploadReplySchema>;
export type FindFloorsReply = z.infer<typeof findFloorsReplySchema>;
export type ReadPlanReply = z.infer<typeof readPlanReplySchema>;
export type Refusal = z.infer<typeof refusalSchema>;
export type ErrorReply = z.infer<typeof errorReplySchema>;
