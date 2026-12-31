import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import { copyOf } from "../../../lib/plan/furniture/new-piece.ts";
import type { Arranging } from "../plan/arranging.ts";

export type PieceChange = "move" | "duplicate" | "swap" | "remove";
type Change = (piece: ArrangedPiece, arranging: Arranging) => void;

const CHANGES: Record<PieceChange, Change> = {
  move: (piece, { onTake }) => onTake(piece),
  duplicate: (piece, { onPickUp }) => onPickUp(copyOf(piece)),
  swap: (piece, { onSwap }) => onSwap(piece),
  remove: (piece, { units, onArrange, onSay }) => {
    if (onArrange({ kind: "remove", id: piece.id })) {
      onSay(`Removed the ${nameOf(piece, units)}`);
    }
  },
};

export function changePiece(change: PieceChange, piece: ArrangedPiece, arranging: Arranging): void {
  CHANGES[change](piece, arranging);
}

export function isPieceChange(name: string): name is PieceChange {
  return Object.hasOwn(CHANGES, name);
}
