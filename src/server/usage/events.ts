import { z } from "zod";

import { idSchema } from "../../lib/id.ts";
import { readingProblemSchema } from "../../lib/readings.ts";

const count = z.int().min(0);
const duration = z.number().min(0);

const readingStartedSchema = z.discriminatedUnion("kind", [
  z.strictObject({ reading: idSchema, kind: z.literal("search"), pages: count }),
  z.strictObject({ reading: idSchema, kind: z.enum(["home", "again"]), floors: count }),
]);

const readingEndedSchema = z.strictObject({
  reading: idSchema,
  position: count,
  kind: z.enum(["search", "floor", "again"]),
  result: z.enum(["done", "failed", "cancelled"]),
  reason: readingProblemSchema.nullable(),
  answer: z.enum(["new", "first", "saved", "late"]).nullable(),
  neededSecondLook: z.boolean(),
  seconds: z.strictObject({ waited: duration, prepared: duration, asked: duration }).nullable(),
});

const fableSavedSchema = z.strictObject({
  from: z.enum(["reading", "sample"]),
  floors: count,
  readings: z.array(idSchema),
});

const fableEditedSchema = z.strictObject({
  parts: z.array(z.enum(["name", "units", "sun", "paint", "roof", "floors", "plan", "furniture"])),
  saves: count,
  products: count,
});

export const storedEventSchema = z.discriminatedUnion("name", [
  z.strictObject({
    name: z.enum(["visited", "stores-browsed", "fable-opened", "fable-deleted"]),
    details: z.strictObject({}),
  }),
  z.strictObject({ name: z.literal("reading-started"), details: readingStartedSchema }),
  z.strictObject({ name: z.literal("reading-ended"), details: readingEndedSchema }),
  z.strictObject({ name: z.literal("fable-saved"), details: fableSavedSchema }),
  z.strictObject({ name: z.literal("fable-edited"), details: fableEditedSchema }),
]);

export type StoredEvent = z.infer<typeof storedEventSchema>;
export type EndedReading = z.infer<typeof readingEndedSchema>;
export type FablePart = z.infer<typeof fableEditedSchema>["parts"][number];

type FableEdited = { name: "fable-edited"; details: { parts: FablePart[] } };
type Named = Exclude<StoredEvent, { name: "fable-edited" }> | FableEdited;
export type UsageEvent = Named & { at: Date; userId: string; fableId: string | null };
