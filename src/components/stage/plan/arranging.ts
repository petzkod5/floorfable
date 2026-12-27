import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import type { FurnitureEdit } from "../../../lib/plan/furniture/arrange.ts";

export type AddNearby = (piece: ArrangedPiece, angle: number | null) => void;
export type Arranging = {
  coming: ArrangedPiece | null;
  taken: ArrangedPiece | null;
  swapped: ArrangedPiece | null;
  added: string | null;
  onArrange: (edit: FurnitureEdit) => boolean;
  onPickUp: (piece: ArrangedPiece) => void;
  onTake: (piece: ArrangedPiece) => void;
  onAddNearby: AddNearby;
  onSwap: (piece: ArrangedPiece) => void;
  onPutAway: () => void;
  onSay: (text: string) => void;
};
