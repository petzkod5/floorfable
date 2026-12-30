import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import type { FloorToArrange } from "../../../lib/plan/furniture/arrange.ts";
import type { Wall } from "../../../lib/plan/model.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { Editing } from "../edit/editing.ts";
import type { Arranging } from "../plan/arranging.ts";
import type { Sight } from "./sight.ts";
import type { WalkHand } from "./walk-hand.ts";

export type FurnitureWindowControl = { isOpen: boolean; onOpen: () => void };
export type Lifted = { floor: number; index: number };
export type Surroundings = { floor: FloorToArrange; walls: Wall[] };
export type Carrying = {
  hand: WalkHand;
  piece: ArrangedPiece | null;
  lifted: Lifted | null;
  sight: Sight;
  isHandFree: boolean;
  around: Surroundings | null;
  arranging: Arranging | null;
  furnitureWindow: FurnitureWindowControl;
};

export function unitsOf(arranging: Arranging | null): Units {
  return arranging?.units ?? "m";
}

export function inHandOf(arranging: Arranging | null): ArrangedPiece | null {
  return arranging?.coming ?? arranging?.taken ?? null;
}

export function stepBack(editing: Editing | null, { hand, arranging }: Carrying, onLeaveWalk: () => void): void {
  if (editing?.editor.isOn === true) {
    editing.editor.onPutAway();
  } else if (inHandOf(arranging)) {
    arranging?.onPutAway();
  } else if (!hand.wasJustEmptied()) {
    onLeaveWalk();
  }
}
