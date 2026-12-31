import { z } from "zod";

import { hasNull } from "../has-null.ts";
import { idSchema } from "../id.ts";
import { readingProblemSchema } from "../readings.ts";

export const CALLS_IN_A_ROW = 20;
export const MOST_TYPED = 2000;
export const MOST_AT_ONCE = 50;
export const MOST_DESCRIBED = 60_000;
export const MOST_PICTURED = 1_000_000;

const MOST_STEP_WORDS = 400;
const MOST_TOOL_ID = 200;
const PNG_IN_BASE64 = /^iVBORw0KGgo[\w+/]*={0,2}$/u;
const UNREADABLE = "That has a character in it that can't be sent. Type it again.";

const describedSchema = z
  .string()
  .max(MOST_DESCRIBED)
  .refine((text) => !hasNull(text));

export const newMessageSchema = z.object({
  id: idSchema,
  fable: idSchema,
  words: z
    .string()
    .trim()
    .min(1, "Type what you'd like first.")
    .max(MOST_TYPED, `Use ${MOST_TYPED} characters or fewer.`)
    .refine((words) => !hasNull(words), UNREADABLE),
  home: describedSchema,
});

export const stepSchema = z.object({
  outcome: z.enum(["done", "refused", "looked"]),
  words: z
    .string()
    .min(1)
    .max(MOST_STEP_WORDS)
    .refine((words) => !hasNull(words)),
});

const stepsSchema = z.array(stepSchema).max(MOST_AT_ONCE);

const resultSchema = z.object({
  id: z.string().min(1).max(MOST_TOOL_ID),
  step: stepSchema,
  answer: describedSchema.min(1),
  picture: z.string().max(MOST_PICTURED).regex(PNG_IN_BASE64).nullable(),
});

export const resultsSchema = z.object({
  round: z.int().min(1),
  results: z.array(resultSchema).min(1).max(MOST_AT_ONCE),
});

export const unreportedSchema = z.object({ round: z.int().min(0), steps: stepsSchema });

export const wantedSchema = z.object({ id: z.string(), name: z.string(), input: z.unknown() });

export const assistantProblemSchema = readingProblemSchema.exclude(["unusable-plan", "unreadable-picture"]);

export const messageSchema = z.object({
  id: idSchema,
  words: z.string(),
  state: z.enum(["waiting", "asking", "acting", "paused", "done", "failed", "stopped"]),
  round: z.int(),
  wanted: z.array(wantedSchema),
  steps: z.array(stepSchema),
  answer: z.string().nullable(),
  problem: assistantProblemSchema.nullable(),
});

export const messageReplySchema = z.object({ message: messageSchema, isPaused: z.boolean() });
export const conversationReplySchema = z.object({ messages: z.array(messageSchema) });

export type NewMessage = z.infer<typeof newMessageSchema>;
export type Step = z.infer<typeof stepSchema>;
export type ActionResult = z.infer<typeof resultSchema>;
export type Results = z.infer<typeof resultsSchema>;
export type Unreported = z.infer<typeof unreportedSchema>;
export type Wanted = z.infer<typeof wantedSchema>;
export type AssistantProblem = z.infer<typeof assistantProblemSchema>;
export type Message = z.infer<typeof messageSchema>;
export type MessageReply = z.infer<typeof messageReplySchema>;
export type ConversationReply = z.infer<typeof conversationReplySchema>;

export function isUnfinished({ state }: Pick<Message, "state">): boolean {
  return state === "waiting" || state === "asking" || state === "acting";
}
