import { z } from "zod";

import { arrangementSchema } from "../../../lib/arrangement.ts";
import type { BareHouse } from "../../../lib/house/furnish-house.ts";
import { FURNITURE_TYPES } from "../../../lib/plan/furniture/catalog.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Plan } from "../../../lib/plan/model.ts";
import { openingKindSchema, roomKindSchema, stairWaySchema } from "../../../lib/plan/schema.ts";

const spotSchema = z.object({ x: z.number(), z: z.number() });

const wallSchema = z.object({
  start: spotSchema,
  end: spotSchema,
  length: z.number(),
  thickness: z.number(),
  exterior: z.boolean(),
  extendStart: z.number(),
  extendEnd: z.number(),
  openings: z.array(z.object({ kind: openingKindSchema, from: z.number(), to: z.number() })),
});

const roomSchema = z.object({
  name: z.string(),
  kind: roomKindSchema,
  corners: z.array(spotSchema),
  area: z.number(),
});

const planSchema = z.object({
  walls: z.array(wallSchema),
  rooms: z.array(roomSchema),
  stairs: z.array(z.object({ way: stairWaySchema, path: z.array(spotSchema), width: z.number() })),
  width: z.number(),
  depth: z.number(),
  scale: z.object({ metersPerPixel: z.number(), source: z.enum(["measured", "estimated"]) }),
  warnings: z.array(z.string()),
  unplaced: z.number(),
}) satisfies z.ZodType<Plan>;

const levelSchema = z.object({
  plan: planSchema,
  placed: planSchema,
  shift: spotSchema,
  base: z.number(),
  arrangement: arrangementSchema.nullable(),
});

const boxSchema = z.object({ at: spotSchema, along: spotSchema, width: z.number(), depth: z.number() });
const stairSchema = z.object({
  ramps: z.array(z.object({ box: boxSchema, low: z.number(), high: z.number() })),
  bottom: z.number(),
  top: z.number(),
});

export const bareHouseSchema = z.object({
  levels: z.array(levelSchema),
  stairs: z.array(stairSchema),
}) satisfies z.ZodType<BareHouse>;

const standingShape = {
  at: spotSchema,
  angle: z.number(),
  width: z.number(),
  depth: z.number(),
  height: z.number(),
};
const pieceSchema = z.union([
  z.object({ type: z.enum(FURNITURE_TYPES), ...standingShape }),
  z.object({ type: z.literal("product"), ...standingShape }),
]);

export const piecesSchema = z.array(z.array(pieceSchema)) satisfies z.ZodType<ShownPiece[][]>;
