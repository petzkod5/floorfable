import type { RefObject } from "react";

import type { Coat, PaintColor, PaintSpot, PaintTarget } from "../../../lib/plan/paint/coats.ts";

export type Paint = { color: PaintColor };

export type Editor = {
  isOn: boolean;
  paint: Paint | null;
  canUndo: boolean;
  onPick: (paint: Paint, firstCoatOn: PaintSpot | null) => void;
  onPaint: (at: PaintSpot) => void;
  onUndo: () => void;
  onPutAway: () => void;
};

export type Place = { left: number; top: number };
export type ChoosingColor = {
  step: "colors";
  target: PaintTarget | null;
  place: Place | null;
  trying: Paint | null;
};
export type Choice =
  | { step: "menu"; target: PaintTarget; place: Place }
  | { step: "wheel"; target: PaintTarget | null }
  | ChoosingColor;
type Choosing = { choice: Choice | null; onChoice: (choice: Choice | null) => void };
export type Decorating = Choosing & { coats: Coat[]; editor: Editor | null };
export type Editing = Choosing & { editor: Editor; aimedAt: RefObject<PaintTarget | null> };

export const CHOOSING_COLOR: ChoosingColor = { step: "colors", target: null, place: null, trying: null };

export function isPointing({ editor, choice }: Editing): boolean {
  return editor.isOn || choice !== null;
}
