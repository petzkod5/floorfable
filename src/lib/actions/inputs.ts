import { z } from "zod";

import {
  appliancePieceSchema,
  cabinetPieceSchema,
  cabinetStyleSchema,
  fittedShowerPieceSchema,
  hingeSchema,
  metersSchema,
  productPieceSchema,
  showerBenchSchema,
  simplePieceSchema,
  vanitySchema,
} from "../arrangement.ts";
import type { ArrangedPiece } from "../arrangement.ts";
import { storeySchema } from "../floors.ts";
import { describeAppliancesOnSale, hangsOnWall, optionsOf, usualBottomOf } from "../plan/furniture/appliances.ts";
import { builtInsOf, fitBuiltIns } from "../plan/furniture/built-ins.ts";
import { describeCabinetsOnSale, FIRST_STYLE, hangs, resize, usualBottom } from "../plan/furniture/cabinets.ts";
import { describeCountertops } from "../plan/furniture/countertops.ts";
import { asOnSale, describeBenches, describeShowersOnSale, FIRST_SHOWER } from "../plan/furniture/showers.ts";
import { describeTubsOnSale } from "../plan/furniture/tubs.ts";

const OWN_PLACE = { id: true, at: true, angle: true, placedBy: true } as const;
const HALF_TURN = 180;

export const floorInput = storeySchema.describe(
  "The number of the floor, as describe-home gives it. The ground floor is usually 0, the basement -1.",
);

export const roomInput = z.string().describe("The id of the room, as describe-home gives it, such as living-room.");

export const colorInput = z
  .string()
  .regex(/^#[\da-f]{6}$/iu, "Give the color as # and six hexadecimal digits, such as #9fb08c.")
  .toLowerCase()
  .describe("The color as # and six hexadecimal digits, such as #9fb08c.");

export const pieceIdInput = z
  .string()
  .describe("The id of the piece, as describe-home gives it. It belongs to one floor.");

export const spotInput = z
  .strictObject({ x: metersSchema, z: metersSchema })
  .describe(
    "Where the middle of the piece stands, in metres from the middle of the ground floor: x runs right and z runs down the plan. Upper floors and basements use the same middle.",
  );

export const angleInput = z
  .number()
  .describe("Where the front of the piece faces on the plan, in degrees: 0 is down, 90 right, 180 up and 270 left.");

const simpleItemInput = z.strictObject(simplePieceSchema.omit(OWN_PLACE).shape).describe("Simple furniture.");
const productItemInput = z
  .strictObject(productPieceSchema.omit(OWN_PLACE).shape)
  .describe("A product from a store, with its true size in metres.");

export const vanityInput = z.strictObject({
  fronts: vanitySchema.shape.fronts
    .optional()
    .describe(
      "Doors, drawers or both. With both, vanities 24 and 30 inches wide have a drawer under the doors, those 36 and 48 wide a stack of drawers on one side, and double ones a stack between the basins.",
    ),
  drawersOn: hingeSchema
    .optional()
    .describe("The side of the stack of drawers, seen from the front, on a vanity 36 or 48 inches wide with both."),
  basin: vanitySchema.shape.basin.optional().describe("The shape of its basins."),
  tap: vanitySchema.shape.tap.optional().describe("The finish of its taps."),
});

const { ovens: ovensSchema, cooktop: cooktopSchema, finish: finishSchema } = cabinetPieceSchema.shape;
const cabinetItemInput = z
  .strictObject({
    ...cabinetPieceSchema.omit(OWN_PLACE).shape,
    bottom: cabinetPieceSchema.shape.bottom
      .unwrap()
      .optional()
      .describe(
        "How high the bottom of a wall cabinet or medicine cabinet hangs above the floor, in metres. Leave it out for the usual height. The other cabinets always stand on the floor.",
      ),
    hinge: hingeSchema.default("left").describe("The side a single door is hinged on, seen from the front."),
    style: cabinetStyleSchema.default(FIRST_STYLE).describe("Use the same style for a whole kitchen."),
    ovens: ovensSchema
      .unwrap()
      .optional()
      .describe("What an oven cabinet holds, an oven with a microwave above it if left out. The others have none."),
    cooktop: cooktopSchema
      .unwrap()
      .optional()
      .describe(
        "A cooktop in the countertop. Only a base cabinet 30 or 36 inches wide with a countertop can have one, and the others go without.",
      ),
    finish: finishSchema
      .unwrap()
      .optional()
      .describe(
        "The finish of the built-in ovens or cooktop, stainless if left out. Use that of the other appliances.",
      ),
    vanity: vanityInput
      .optional()
      .describe("What a vanity looks like. Whatever you leave out gets the usual look. The others have none."),
  })
  .describe(
    `A kitchen cabinet, a bathroom vanity or a medicine cabinet. A wall cabinet hangs with its whole back on a wall, not in front of a window. The others stand on the floor. Give its size in metres, with 0.0254 to the inch. These are the sizes sold, in inches: ${describeCabinetsOnSale()}. A corner base or corner wall cabinet takes up its whole square. Its back and its left side, seen from the front, belong against the two walls of a corner. Base, drawer-base and corner-base cabinets draw their part of the countertop, 1.5 inches thick, so flush ones look like one top. These are the countertops to choose from: ${describeCountertops()}. Its free edges can be square, rounded or chamfered. Null leaves it out. A vanity belongs in a bathroom, with its back against a wall. It has one basin, or two from 60 inches on, each with a tap and a mirror on the wall above it, and always a countertop. Choose it over the simple washbasin, unless the person wants that. A medicine cabinet (type medicine) hangs on any free stretch of wall, over a basin or not, with its whole back on the wall and not in front of a window. It has one mirrored door up to 24 inches wide and two from 30 on, and of the style it only takes the color, for its sides. Where it covers the mirror over a basin, that mirror goes away. To hang it over a basin, give the place yourself: the x and z of the middle of the vanity, moved back until its back meets the wall. For wall ovens, take an oven cabinet, and to cook without a range, a base cabinet with a cooktop. To build a row, place the first cabinet, for an L a corner cabinet, where find-free-places says, and every next one with beside. For an island, stand base and drawer-base cabinets free in the room, side by side, and a second row back to back with the first if there's space to walk around.`,
  );

const appliance = appliancePieceSchema.shape;
const applianceItemInput = z
  .strictObject({
    kind: appliance.kind,
    type: appliance.type,
    size: appliance.size,
    bottom: appliance.bottom
      .unwrap()
      .optional()
      .describe(
        "How high the bottom of a microwave or hood hangs above the floor, in metres. Leave it out for the usual height. The other appliances always stand on the floor. Where a microwave or under-cabinet hood is added or moved to a place under a wall cabinet, its top goes flush to that cabinet instead. To hang it lower there, swap it for one of the same type and size with another bottom.",
      ),
    finish: appliance.finish.default("stainless").describe("Use the same finish for all appliances of a kitchen."),
    top: appliance.top.unwrap().optional().describe("What a range cooks on, gas if left out. The others have none."),
    hinge: hingeSchema
      .optional()
      .describe("The side the doors of a top-freezer or bottom-freezer fridge are hinged on, left if left out."),
    countertop: appliance.countertop
      .unwrap()
      .optional()
      .describe(
        "The part of the countertop over a dishwasher. Leave it out to take the one of the cabinet beside it. Null leaves the dishwasher bare. The others have none.",
      ),
  })
  .describe(
    `A fridge, range, dishwasher, microwave or range hood in a real size. Wall ovens and cooktops are parts of cabinets instead. Choose it over the simple fridge and stove, unless the person wants those. Fridges, ranges and dishwashers stand flush in a row of cabinets, so place them like one, with beside. A dishwasher goes between base cabinets and draws its own part of their countertop, so put it beside one that already stands. Microwaves and hoods hang with their whole back on a wall, not in front of a window. find-free-places gives the places centered above a range or a cooktop first. If a wall cabinet should hang above the range too, take one 18 inches high, which starts 66 inches above the floor and leaves room for a hood or the larger microwave. Give its size in metres, with 0.0254 to the inch. These are the sizes sold, in inches: ${describeAppliancesOnSale()}.`,
  );

export const SHOWER_WORDS = {
  entrance:
    "How people get in: through a sliding door, a hinged door, or an open side with a fixed panel of glass and no door. Narrow showers only take a hinged door. The ones that start with tub make it a bathtub with a shower head: tub has no glass, tub-screen a fixed panel of glass at the end of the shower head, and tub-sliding sliding doors on the tub.",
  fixedSide:
    "Seen from the front: the side a hinged door is hinged on, or the side where the fixed glass of the other entrances stands. With a tub: the end of the shower head and the tap.",
  tile: "The color of the tiles on its walls, as # and six hexadecimal digits.",
  bench: `A tiled bench inside, along the whole of one end or in a back corner, on the left or right seen from the front. ${describeBenches()} A bathtub has none. It never stands in the entrance. So with one along an end, fixedSide follows the bench: its side with a sliding door or an open entrance, and the opposite side with a hinged door.`,
};
export const benchInput = z.strictObject(showerBenchSchema.shape);
const shower = fittedShowerPieceSchema.shape;
const showerItemInput = z
  .strictObject({
    kind: shower.kind,
    size: shower.size,
    entrance: shower.entrance.default(FIRST_SHOWER.entrance).describe(SHOWER_WORDS.entrance),
    fixedSide: shower.fixedSide.default(FIRST_SHOWER.fixedSide).describe(SHOWER_WORDS.fixedSide),
    frame: shower.frame.default(FIRST_SHOWER.frame).describe("The finish of its frame, handle and shower head."),
    tile: shower.tile.default(FIRST_SHOWER.tile).describe(SHOWER_WORDS.tile),
    bench: benchInput.optional().describe(`${SHOWER_WORDS.bench} Leave it out for a shower without one.`),
  })
  .describe(
    `A glass shower in a real size, with its tray, drain, shower head and valve. Choose it over the simple shower, unless the person wants that one. Its entrance is at the front. Every other side that stands against a wall gets tiles, and every free side gets glass, so there is nothing to say about them. Stand its back against a wall, in a corner or between two walls where there is one, as find-free-places says. A side with a window or door behind it stays glass. Give its size in metres, with 0.0254 to the inch. These are the sizes sold, in inches: ${describeShowersOnSale()}. An entrance that starts with tub makes it a bathtub 20 inches high with a shower head at one end. Every other action treats that as a glass shower. Choose it when someone wants to shower in a bathtub, and the simple bathtub when they don't. A side of a tub without a wall stays open. Put the end of the shower head against a wall if there is one. Else a pipe that stands on the tub carries it. These are the sizes sold as a bathtub, in inches: ${describeTubsOnSale()}. Any other size of a shower or a bathtub becomes the nearest one sold.`,
  );

export const itemInput = z.discriminatedUnion("kind", [
  simpleItemInput,
  productItemInput,
  cabinetItemInput,
  applianceItemInput,
  showerItemInput,
]);
export const itemOrPieceInput = z.discriminatedUnion("kind", [
  simpleItemInput,
  productItemInput,
  cabinetItemInput,
  applianceItemInput,
  showerItemInput,
  z.strictObject({ kind: z.literal("in-home"), id: pieceIdInput }).describe("A piece that already stands there."),
]);

export type Item = z.infer<typeof itemInput>;

export function toPiece(item: Item, id: string): ArrangedPiece {
  const placement = { id, at: { x: 0, z: 0 }, angle: 0, placedBy: "person" } as const;
  if (item.kind === "cabinet") {
    const size = resize(item.type, item.size, {});
    const usual = usualBottom(item.type, size);
    const bottom = hangs(item.type) ? (item.bottom ?? usual) : usual;
    return { kind: item.kind, ...placement, ...fitBuiltIns({ ...item, size, bottom }) };
  }
  if (item.kind === "appliance") {
    const { top, hinge, countertop, bottom = usualBottomOf(item.type), ...plain } = item;
    return {
      ...plain,
      bottom: hangsOnWall(item.type) ? bottom : 0,
      ...optionsOf(item.type, { top, hinge, countertop }),
      ...placement,
    };
  }
  const piece = { ...item, ...placement };
  return piece.kind === "fitted-shower" ? asOnSale(piece) : piece;
}

export function toItem(piece: ArrangedPiece): Item {
  if (piece.kind === "simple") {
    return { kind: piece.kind, type: piece.type };
  }
  if (piece.kind === "cabinet") {
    const { kind, type, size, bottom, hinge, style } = piece;
    return { kind, type, size, bottom, hinge, style, ...builtInsOf(piece) };
  }
  if (piece.kind === "appliance") {
    const { kind, type, size, bottom, finish } = piece;
    return { kind, type, size, bottom, finish, ...optionsOf(type, piece) };
  }
  if (piece.kind === "fitted-shower") {
    const { kind, size, entrance, fixedSide, frame, tile, bench } = piece;
    return { kind, size, entrance, fixedSide, frame, tile, ...(bench && { bench }) };
  }
  const { kind, productId, optionId, title, size, look } = piece;
  return { kind, productId, optionId, title, size, ...(look && { look }) };
}

export function toRadians(degrees: number): number {
  return (degrees * Math.PI) / HALF_TURN;
}

export function toDegrees(radians: number): number {
  return (radians * HALF_TURN) / Math.PI;
}
