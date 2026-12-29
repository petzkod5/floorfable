import { z } from "zod";

import {
  cabinetPieceSchema,
  cabinetStyleSchema,
  hingeSchema,
  metersSchema,
  productPieceSchema,
  simplePieceSchema,
} from "../arrangement.ts";
import type { ArrangedPiece } from "../arrangement.ts";
import { storeySchema } from "../floors.ts";
import { describeCabinetsOnSale, FIRST_STYLE, hangs, resize, usualBottom } from "../plan/furniture/cabinets.ts";
import { describeCountertops } from "../plan/furniture/countertops.ts";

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

const cabinetItemInput = z
  .strictObject({
    ...cabinetPieceSchema.omit(OWN_PLACE).shape,
    bottom: cabinetPieceSchema.shape.bottom
      .unwrap()
      .optional()
      .describe(
        "How high the bottom of a wall cabinet hangs above the floor, in metres. Leave it out for the usual height. The other cabinets always stand on the floor.",
      ),
    hinge: hingeSchema.default("left").describe("The side a single door is hinged on, seen from the front."),
    style: cabinetStyleSchema.default(FIRST_STYLE).describe("Use the same style for a whole kitchen."),
  })
  .describe(
    `A kitchen cabinet. A wall cabinet hangs with its whole back on a wall, not in front of a window. The others stand on the floor. Give its size in metres, with 0.0254 to the inch. These are the sizes sold, in inches: ${describeCabinetsOnSale()}. A corner base or corner wall cabinet takes up its whole square. Its back and its left side, seen from the front, belong against the two walls of a corner. Base, drawer-base and corner-base cabinets draw their part of the countertop, 1.5 inches thick, so flush ones look like one top. These are the countertops to choose from: ${describeCountertops()}. Its free edges can be square, rounded or chamfered. Null leaves it out. To build a row, place the first cabinet, for an L a corner cabinet, where find-free-places says, and every next one with beside. For an island, stand base and drawer-base cabinets free in the room, side by side, and a second row back to back with the first if there's space to walk around.`,
  );

export const itemInput = z.discriminatedUnion("kind", [simpleItemInput, productItemInput, cabinetItemInput]);
export const itemOrPieceInput = z.discriminatedUnion("kind", [
  simpleItemInput,
  productItemInput,
  cabinetItemInput,
  z.strictObject({ kind: z.literal("in-home"), id: pieceIdInput }).describe("A piece that already stands there."),
]);

export type Item = z.infer<typeof itemInput>;

export function toPiece(item: Item, id: string): ArrangedPiece {
  const placement = { id, at: { x: 0, z: 0 }, angle: 0, placedBy: "person" } as const;
  if (item.kind !== "cabinet") {
    return { ...item, ...placement };
  }
  const { type, bottom } = item;
  const size = resize(type, item.size, {});
  const usual = usualBottom(type, size);
  return { ...item, size, bottom: hangs(type) ? (bottom ?? usual) : usual, ...placement };
}

export function toItem(piece: ArrangedPiece): Item {
  if (piece.kind === "simple") {
    return { kind: piece.kind, type: piece.type };
  }
  if (piece.kind === "cabinet") {
    const { kind, type, size, bottom, hinge, style } = piece;
    return { kind, type, size, bottom, hinge, style };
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
