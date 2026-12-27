import { z } from "zod";

import { FLOOR_LIMIT, floorLabelSchema, fableTitleSchema, MAX_FLOORS } from "./fable.ts";
import { MAX_PAGES } from "./floors.ts";
import { roofPlanSchema } from "./house/roof-plan.ts";
import { idSchema } from "./id.ts";

export const MAX_UNFINISHED = 3;

export const readingProblemSchema = z.enum([
  "busy",
  "unreachable",
  "spend-limit",
  "misconfigured",
  "declined",
  "too-detailed",
  "bad-answer",
  "unusable-plan",
  "unreadable-picture",
  "signed-out",
  "interrupted",
]);

const searchSchema = z.object({
  kind: z.literal("search"),
  id: idSchema,
  pages: z
    .array(idSchema)
    .min(1, "Choose a floor plan to upload.")
    .max(MAX_PAGES, `Only ${MAX_PAGES} pages can be searched at a time.`),
});

const homeSchema = z.object({
  kind: z.literal("home"),
  id: idSchema,
  title: fableTitleSchema,
  roof: roofPlanSchema.nullable(),
  fable: idSchema,
  again: z.boolean(),
  floors: z
    .array(floorLabelSchema.extend({ picture: idSchema }))
    .min(1)
    .max(MAX_FLOORS, FLOOR_LIMIT),
});

export const newReadingSchema = z.discriminatedUnion("kind", [searchSchema, homeSchema]);

const taskStateSchema = z.object({
  position: z.int(),
  state: z.enum(["waiting", "preparing", "reading", "done", "failed"]),
  problem: readingProblemSchema.nullable(),
});

export const readingStateSchema = z.object({
  tasks: z.array(taskStateSchema),
  homesAhead: z.int(),
  isPaused: z.boolean(),
});

const waitingFloorSchema = taskStateSchema.extend({
  name: z.string(),
  storey: z.int(),
  tryNumber: z.int(),
  canTryAgain: z.boolean(),
  isInFable: z.boolean(),
});

const waitingHomeSchema = readingStateSchema.extend({
  id: idSchema,
  title: z.string(),
  roof: roofPlanSchema.nullable(),
  fable: idSchema,
  again: z.boolean(),
  tasks: z.array(waitingFloorSchema),
});

export const waitingHomesReplySchema = z.object({ homes: z.array(waitingHomeSchema) });

export const newTriesSchema = z.object({
  tries: z
    .array(z.object({ position: z.int().min(0), tryNumber: z.int().min(1) }))
    .min(1)
    .max(MAX_FLOORS),
});

export type ReadingProblem = z.infer<typeof readingProblemSchema>;
export type NewReading = z.infer<typeof newReadingSchema>;
export type NewSearch = z.infer<typeof searchSchema>;
export type NewHome = z.infer<typeof homeSchema>;
export type TaskState = z.infer<typeof taskStateSchema>;
export type ReadingState = z.infer<typeof readingStateSchema>;
export type WaitingFloor = z.infer<typeof waitingFloorSchema>;
export type WaitingHome = z.infer<typeof waitingHomeSchema>;
export type FailedTry = z.infer<typeof newTriesSchema>["tries"][number];
