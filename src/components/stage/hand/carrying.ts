import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import type { Editing } from "../edit/editing.ts";
import type { Arranging } from "../plan/arranging.ts";
import type { WalkHand } from "./walk-hand.ts";

export type FurnitureWindowControl = { isOpen: boolean; onOpen: () => void };
export type Carrying = {
  hand: WalkHand;
  piece: ArrangedPiece | null;
  arranging: Arranging | null;
  furnitureWindow: FurnitureWindowControl;
};

export function stepBack(editing: Editing | null, { hand, arranging }: Carrying, onLeaveWalk: () => void): void {
  if (editing?.editor.isOn === true) {
    editing.editor.onPutAway();
  } else if (arranging?.coming) {
    arranging.onPutAway();
  } else if (!hand.wasJustEmptied()) {
    onLeaveWalk();
  }
}
