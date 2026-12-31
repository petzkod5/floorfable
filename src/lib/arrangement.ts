import { z } from "zod";

import { APPLIANCE_FINISHES, APPLIANCE_TYPES, RANGE_TOPS } from "./plan/furniture/appliances.ts";
import { BACKSPLASH_HEIGHTS, BACKSPLASH_PATTERNS, TILE_TURNS } from "./plan/furniture/backsplashes.ts";
import { COOKTOPS, OVEN_CHOICES } from "./plan/furniture/built-ins.ts";
import {
  CABINET_TYPES,
  COUNTERTOP_EDGES,
  COUNTERTOP_MATERIALS,
  DOOR_STYLES,
  HANDLE_STYLES,
  HINGES,
} from "./plan/furniture/cabinets.ts";
import { FURNITURE_TYPES } from "./plan/furniture/catalog.ts";
import { BENCH_KINDS } from "./plan/furniture/shower-benches.ts";
import { SHOWER_ENTRANCES, SHOWER_FRAMES } from "./plan/furniture/showers.ts";
import { TUB_ENTRANCES } from "./plan/furniture/tubs.ts";
import { BASIN_SHAPES, TAP_FINISHES, VANITY_FRONTS } from "./plan/furniture/vanities.ts";

export const MAX_PIECES = 500;

const MAX_PIECE_ID = 64;
const MAX_CATALOG_ID = 300;
const MAX_PRODUCT_TITLE = 500;
const MAX_CATEGORY = 64;
const FARTHEST = 10_000;
const LONGEST_SIDE = 20;

export const metersSchema = z.number().min(-FARTHEST).max(FARTHEST);
const sideSchema = z.number().positive().max(LONGEST_SIDE);
export const sizeSchema = z.object({ width: sideSchema, depth: sideSchema, height: sideSchema });
export const productTitleSchema = z.string().min(1).max(MAX_PRODUCT_TITLE);
export const categorySlugSchema = z.string().min(1).max(MAX_CATEGORY);
export const catalogIdSchema = z.string().min(1).max(MAX_CATALOG_ID);

export const colorSchema = z.string().regex(/^#[0-9a-f]{6}$/iu);

const placementSchema = z.object({
  id: z.string().min(1).max(MAX_PIECE_ID),
  at: z.object({ x: metersSchema, z: metersSchema }),
  angle: z.number(),
  placedBy: z.enum(["rules", "person", "designer"]),
});

export const simplePieceSchema = placementSchema.extend({ kind: z.literal("simple"), type: z.enum(FURNITURE_TYPES) });

const lookSchema = z.object({
  category: categorySlugSchema,
  color: colorSchema.nullable(),
});

export const productPieceSchema = placementSchema.extend({
  kind: z.literal("product"),
  productId: catalogIdSchema,
  optionId: catalogIdSchema,
  title: productTitleSchema,
  size: sizeSchema,
  look: lookSchema.exactOptional(),
});

export const hingeSchema = z.enum(HINGES);
export const backsplashSchema = z.object({
  pattern: z.enum(BACKSPLASH_PATTERNS),
  color: colorSchema,
  grout: colorSchema.nullable().default(null),
  height: z.enum(BACKSPLASH_HEIGHTS).default("standard"),
  turned: z.literal(TILE_TURNS).default(0),
});
const countertopSchema = z
  .object({
    material: z.enum(COUNTERTOP_MATERIALS),
    color: colorSchema,
    edge: z.enum(COUNTERTOP_EDGES).default("square"),
    backsplash: backsplashSchema.exactOptional(),
  })
  .nullable();
export const cabinetStyleSchema = z.object({
  door: z.enum(DOOR_STYLES),
  color: colorSchema,
  handle: z.enum(HANDLE_STYLES),
  countertop: countertopSchema,
});

const finishSchema = z.enum(APPLIANCE_FINISHES);

export const vanitySchema = z.object({
  fronts: z.enum(VANITY_FRONTS),
  drawersOn: hingeSchema,
  basin: z.enum(BASIN_SHAPES),
  tap: z.enum(TAP_FINISHES),
});

export const cabinetPieceSchema = placementSchema.extend({
  kind: z.literal("cabinet"),
  type: z.enum(CABINET_TYPES),
  size: sizeSchema,
  bottom: z.number().min(0).max(LONGEST_SIDE).default(0),
  hinge: hingeSchema,
  style: cabinetStyleSchema,
  ovens: z.enum(OVEN_CHOICES).exactOptional(),
  cooktop: z.enum(COOKTOPS).exactOptional(),
  finish: finishSchema.exactOptional(),
  vanity: vanitySchema.exactOptional(),
});

export const appliancePieceSchema = placementSchema.extend({
  kind: z.literal("appliance"),
  type: z.enum(APPLIANCE_TYPES),
  size: sizeSchema,
  bottom: z.number().min(0).max(LONGEST_SIDE).default(0),
  finish: finishSchema,
  top: z.enum(RANGE_TOPS).exactOptional(),
  hinge: hingeSchema.exactOptional(),
  countertop: countertopSchema.exactOptional(),
});

export const showerBenchSchema = z.object({ kind: z.enum(BENCH_KINDS), side: hingeSchema });

export const fittedShowerPieceSchema = placementSchema.extend({
  kind: z.literal("fitted-shower"),
  size: sizeSchema,
  entrance: z.enum([...SHOWER_ENTRANCES, ...TUB_ENTRANCES]),
  fixedSide: hingeSchema,
  frame: z.enum(SHOWER_FRAMES),
  tile: colorSchema,
  bench: showerBenchSchema.optional(),
});

export const arrangedPieceSchema = z.discriminatedUnion("kind", [
  simplePieceSchema,
  productPieceSchema,
  cabinetPieceSchema,
  appliancePieceSchema,
  fittedShowerPieceSchema,
]);

export const arrangementSchema = z.object({
  version: z.literal(1),
  pieces: z
    .array(arrangedPieceSchema)
    .max(MAX_PIECES, `A home can hold ${MAX_PIECES} pieces of furniture.`)
    .refine(haveOwnIds, "Two pieces of furniture have the same id."),
});

export type ArrangedPiece = z.infer<typeof arrangedPieceSchema>;
export type CabinetPiece = z.infer<typeof cabinetPieceSchema>;
export type AppliancePiece = z.infer<typeof appliancePieceSchema>;
export type FittedShowerPiece = z.infer<typeof fittedShowerPieceSchema>;
export type Arrangement = z.infer<typeof arrangementSchema>;

function haveOwnIds(pieces: { id: string }[]): boolean {
  return new Set(pieces.map(({ id }) => id)).size === pieces.length;
}
