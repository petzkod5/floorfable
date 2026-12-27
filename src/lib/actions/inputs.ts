import { z } from "zod";

import { metersSchema, productPieceSchema, simplePieceSchema } from "../arrangement.ts";
import type { ArrangedPiece } from "../arrangement.ts";
import { storeySchema } from "../floors.ts";

const OWN_PLACE = { id: true, at: true, angle: true, placedBy: true } as const;
const HALF_TURN = 180;

export const floorInput = storeySchema.describe(
  "The number of the floor, as describe-home gives it. The ground floor is usually 0, the basement -1.",
);

export const roomInput = z.string().describe("The id of the room, as describe-home gives it, such as living-room.");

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

export const itemInput = z.discriminatedUnion("kind", [simpleItemInput, productItemInput]);
export const itemOrPieceInput = z.discriminatedUnion("kind", [
  simpleItemInput,
  productItemInput,
  z.strictObject({ kind: z.literal("in-home"), id: pieceIdInput }).describe("A piece that already stands there."),
]);

export type Item = z.infer<typeof itemInput>;

export function toPiece(item: Item, id: string): ArrangedPiece {
  return { ...item, id, at: { x: 0, z: 0 }, angle: 0, placedBy: "person" };
}

export function toItem(piece: ArrangedPiece): Item {
  if (piece.kind === "simple") {
    return { kind: piece.kind, type: piece.type };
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
