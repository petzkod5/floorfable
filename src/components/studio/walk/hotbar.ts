import { z } from "zod";

import { arrangedPieceSchema, colorSchema } from "../../../lib/arrangement.ts";
import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { paintName } from "../../../lib/paint-colors.ts";
import { asSentence, nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import { newPiece } from "../../../lib/plan/furniture/new-piece.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { SavedRecord } from "../../saved-record.ts";

const itemSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("piece"), piece: arrangedPieceSchema }),
  z.object({ kind: z.literal("paint"), color: colorSchema.nullable() }),
]);
const SLOTS = 9;
const hotbarSchema = z.array(itemSchema.nullable()).length(SLOTS);

export type BarItem = z.infer<typeof itemSchema>;
type Bar = z.infer<typeof hotbarSchema>;

const FIRST_BAR: Bar = [
  pieceItem(newPiece("sofa")),
  pieceItem(newPiece("armchair")),
  pieceItem(newPiece("coffee-table")),
  pieceItem(newPiece("plant")),
  { kind: "paint", color: "#9fb08c" },
  { kind: "paint", color: "#3f7394" },
  null,
  null,
  null,
];

export const hotbar = new SavedRecord<Bar>({ key: "floorfable.bar", schema: hotbarSchema, first: FIRST_BAR });

export function pieceItem(piece: ArrangedPiece): BarItem {
  return { kind: "piece", piece };
}

export function isSameItem(one: BarItem | null, other: BarItem | null): boolean {
  return one !== null && other !== null && looksOf(one) === looksOf(other);
}

export function keepInBar(item: BarItem, slot: number): void {
  const others = hotbar.get().map((kept) => (isSameItem(kept, item) ? null : kept));
  hotbar.set(others.with(slot, item));
}

export function keepIfRoom(item: BarItem): void {
  const bar = hotbar.get();
  const free = bar.indexOf(null);
  if (free !== -1 && !bar.some((kept) => isSameItem(kept, item))) {
    keepInBar(item, free);
  }
}

export function nameOfItem(item: BarItem, units: Units): string {
  if (item.kind === "piece") {
    return asSentence(nameOf(item.piece, units));
  }
  return item.color === null ? "Remove paint" : paintName(item.color);
}

function looksOf(item: BarItem): string {
  if (item.kind === "paint") {
    return `paint ${item.color}`;
  }
  return JSON.stringify({ ...item.piece, id: "", at: null, angle: 0, placedBy: "person" });
}
