import { z } from "zod";

import { roomKindSchema } from "../lib/plan/schema.ts";

const line = z.array(z.number());

export const replySchema = z.object({
  problem: z
    .string()
    .nullable()
    .describe(
      "null for a floor plan. Otherwise one plain sentence saying what the picture shows, with every list left empty.",
    ),
  measurements: z.array(z.object({ meters: z.number(), line: line.describe("[x1, y1, x2, y2]") })),
  guessed_width: z
    .number()
    .nullable()
    .describe("Overall width in metres, only if measurements is empty. Otherwise null."),
  outer_walls: z.array(line).describe("Each [x1, y1, x2, y2, thickness]"),
  inner_walls: z.array(line).describe("Each [x1, y1, x2, y2, thickness]"),
  doors: z.array(line).describe("Each [x1, y1, x2, y2]"),
  windows: z.array(line).describe("Each [x1, y1, x2, y2]"),
  passages: z.array(line).describe("Each [x1, y1, x2, y2]"),
  rooms: z.array(
    z.object({
      name: z.string(),
      kind: roomKindSchema,
      outline: line.describe("[x1, y1, x2, y2, x3, y3, ...]"),
    }),
  ),
  stairs: z.array(
    z.object({
      way: z.enum(["up", "down"]),
      width: z.number(),
      path: line.describe("[x1, y1, x2, y2, ...] from the end people step on from this floor to the other end"),
    }),
  ),
  notes: z.array(z.string()),
});

export type Reply = z.infer<typeof replySchema>;
