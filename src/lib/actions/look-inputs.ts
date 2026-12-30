import { z } from "zod";

import {
  appliancePieceSchema,
  backsplashSchema,
  cabinetPieceSchema,
  cabinetStyleSchema,
  fittedShowerPieceSchema,
  hingeSchema,
  MAX_PIECES,
} from "../arrangement.ts";
import { describeColors, GROUT_COLORS } from "../plan/furniture/backsplashes.ts";
import { TILE_COLORS } from "../plan/furniture/showers.ts";
import { benchInput, floorInput, pieceIdInput, SHOWER_WORDS, vanityInput } from "./inputs.ts";

const { door, color, handle, countertop } = cabinetStyleSchema.shape;
const styleChangeInput = z.strictObject({
  door: door.exactOptional(),
  color: color.exactOptional(),
  handle: handle.exactOptional(),
  countertop: countertop.unwrap().omit({ backsplash: true }).nullable().exactOptional(),
});

const { pattern, color: tileColor, grout, height, turned } = backsplashSchema.shape;
export const backsplashChangeInput = z.strictObject({
  pattern: pattern
    .exactOptional()
    .describe("Needed where there's no backsplash yet. A slab has no tiles, grout or turn."),
  color: tileColor
    .exactOptional()
    .describe(`The color of the tiles or slab: ${describeColors(TILE_COLORS)} or any other.`),
  grout: grout
    .unwrap()
    .exactOptional()
    .describe(`${describeColors(GROUT_COLORS)}, any other color, or null for one that goes with the tiles.`),
  height: height
    .unwrap()
    .exactOptional()
    .describe("low is 4 inches, standard 18 inches, up to the usual wall cabinets, and ceiling all the way up."),
  turned: turned
    .unwrap()
    .exactOptional()
    .describe(
      "How far the tiles are turned on the wall, in degrees. 90 stands subway and stacked tiles upright, and 45 lays them diagonally. Square tiles take 0 or 45, and hexagons 0 or 90. Herringbone points up at 0 and sideways at 90, and at 45 its tiles lie level and upright.",
    ),
});

const { ovens, cooktop, finish: builtInFinish } = cabinetPieceSchema.shape;
export const restyleInput = z
  .strictObject({
    floor: floorInput,
    ids: z
      .array(pieceIdInput)
      .min(1)
      .max(MAX_PIECES)
      .describe("The cabinets to change. Dishwashers among them only take the countertop."),
    hinge: hingeSchema.optional().describe("The side a single door is hinged on, seen from the front."),
    style: styleChangeInput
      .optional()
      .describe(
        "What to change about the style. Whatever you leave out stays. A countertop is replaced as a whole, with its edge, and null takes it away, with the cooktop in it. A vanity keeps its countertop then. A medicine cabinet only takes the color, for its sides.",
      ),
    backsplash: backsplashChangeInput
      .nullable()
      .optional()
      .describe(
        "What to change about the backsplash on the wall above the countertops of the cabinets and dishwashers among them. Whatever you leave out stays. It always goes along the whole connected countertop, also around a corner and behind a range, stove or sink, so one cabinet of each countertop is enough. Null takes it away.",
      ),
    ovens: ovens.unwrap().optional().describe("What the oven cabinets among them hold. Others ignore it."),
    cooktop: cooktop
      .unwrap()
      .nullable()
      .optional()
      .describe(
        "The cooktop for the base cabinets among them that are 30 or 36 inches wide and have a countertop. Others ignore it. Null takes it out.",
      ),
    finish: builtInFinish.unwrap().optional().describe("The finish of the ovens and cooktops built into them."),
    vanity: vanityInput
      .optional()
      .describe("What to change about the vanities among them. Whatever you leave out stays. Others ignore it."),
  })
  .refine(
    (look) =>
      [look.hinge, look.style, look.backsplash, look.ovens, look.cooktop, look.finish, look.vanity].some(
        (wanted) => wanted !== undefined,
      ),
    "Say what to change.",
  );

const { finish, top, countertop: overDishwasher } = appliancePieceSchema.shape;
export const refinishInput = z
  .strictObject({
    floor: floorInput,
    ids: z
      .array(pieceIdInput)
      .min(1)
      .max(MAX_PIECES)
      .describe("The appliances to change. Cabinets with a built-in oven or cooktop among them only take the finish."),
    finish: finish.optional(),
    top: top.unwrap().optional().describe("What the ranges among them cook on. Others ignore it."),
    hinge: hingeSchema
      .optional()
      .describe("The hinge side of the top-freezer and bottom-freezer fridges among them. Others ignore it."),
    countertop: overDishwasher
      .unwrap()
      .unwrap()
      .omit({ backsplash: true })
      .nullable()
      .optional()
      .describe(
        "The countertop over the dishwashers among them, replaced as a whole with its edge. Null takes it away. Others ignore it.",
      ),
  })
  .refine(
    ({ countertop: over, ...wanted }) => over !== undefined || (wanted.finish ?? wanted.top ?? wanted.hinge),
    "Say what to change.",
  );

const { entrance, fixedSide, frame, tile } = fittedShowerPieceSchema.shape;
export const restyleShowerInput = z
  .strictObject({
    floor: floorInput,
    ids: z
      .array(pieceIdInput)
      .min(1)
      .max(MAX_PIECES)
      .describe("The glass showers and bathtubs with a shower head to change."),
    entrance: entrance.optional().describe(SHOWER_WORDS.entrance),
    fixedSide: fixedSide.optional().describe(SHOWER_WORDS.fixedSide),
    frame: frame.optional().describe("The finish of the frame, handle and shower head."),
    tile: tile.optional().describe(SHOWER_WORDS.tile),
    bench: benchInput.nullable().optional().describe(`${SHOWER_WORDS.bench} Null takes it out.`),
  })
  .refine(
    ({ bench, ...look }) => bench !== undefined || (look.entrance ?? look.fixedSide ?? look.frame ?? look.tile),
    "Say what to change.",
  );
