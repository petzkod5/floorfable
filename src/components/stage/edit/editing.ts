import type { RefObject } from "react";

import type { Coat, PaintColor, PaintSpot, PaintTarget } from "../../../lib/plan/paint/coats.ts";

export type Paint = { color: PaintColor };

export type Editor = {
  paint: Paint | null;
  canUndo: boolean;
  onPick: (paint: Paint, firstCoatOn: PaintSpot | null) => void;
  onPaint: (at: PaintSpot) => void;
  onUndo: () => void;
  onPutAway: () => void;
};
export type Decorating = { coats: Coat[]; editor: Editor | null };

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
export type Editing = {
  editor: Editor;
  choice: Choice | null;
  aimedAt: RefObject<PaintTarget | null>;
  onChoice: (choice: Choice | null) => void;
};

export const UNDECORATED: Decorating = { coats: [], editor: null };
