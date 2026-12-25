import { z } from "zod";

import { chartSchema, surfaceSchema } from "./chart.ts";

const numbers = z.instanceof(Float32Array<ArrayBuffer>);
const spots = z.instanceof(Uint16Array<ArrayBuffer>);
const triple = z.tuple([z.number(), z.number(), z.number()]);

const homeSchema = z.object({
  kind: z.literal("home"),
  corners: numbers,
  surfaceOf: spots,
  surfaces: z.array(surfaceSchema),
  part: z.int().nonnegative(),
  parts: z.int().positive(),
});
const daySchema = z.object({
  kind: z.literal("day"),
  sky: numbers,
  sun: z.object({ toward: triple, color: triple }),
  colors: numbers,
  glows: numbers,
});
const seenSchema = z.object({ kind: z.literal("seen"), part: z.int().nonnegative(), seen: spots });
const lightSchema = z.object({
  kind: z.literal("light"),
  light: numbers,
  charts: z.array(chartSchema.nullable()).nullable(),
});

export const orderSchema = z.discriminatedUnion("kind", [homeSchema, daySchema, seenSchema]);
export const answerSchema = z.discriminatedUnion("kind", [seenSchema, lightSchema]);

export type Order = z.infer<typeof orderSchema>;
export type HomeOrder = z.infer<typeof homeSchema>;
export type DayOrder = z.infer<typeof daySchema>;
export type Answer = z.infer<typeof answerSchema>;
export type Light = z.infer<typeof lightSchema>;
