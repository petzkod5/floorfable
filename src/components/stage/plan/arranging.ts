import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import type { FurnitureEdit } from "../../../lib/plan/furniture/arrange.ts";

export type Arranging = {
  coming: ArrangedPiece | null;
  onArrange: (edit: FurnitureEdit) => boolean;
  onPickUp: (piece: ArrangedPiece) => void;
  onPutAway: () => void;
};
