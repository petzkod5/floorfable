import type { RefObject } from "react";

import type { Coat, PaintColor, PaintTarget } from "../../../lib/plan/paint/coats.ts";
import type { NamedSurface } from "../../../lib/plan/paint/paintable-rooms.ts";

export type Paint = { color: PaintColor };

export type Editor = {
  isOn: boolean;
  paint: Paint | null;
  onPick: (paint: Paint, firstCoatOn: PaintTarget | null) => void;
  onPaint: (target: PaintTarget) => void;
  onPutAway: () => void;
};

export type Place = { left: number; top: number };
export type ChoosingColor = {
  step: "colors";
  target: PaintTarget | null;
  place: Place | null;
  trying: Paint | null;
};
export type ChoosingSurface = { step: "surfaces"; target: PaintTarget | null; surface: NamedSurface | null };
export type ChoosingBacksplash = { step: "backsplash"; target: null; over: string };
export type Choice =
  | { step: "menu"; target: PaintTarget; place: Place }
  | { step: "wheel"; target: PaintTarget | null; staysOpen?: boolean }
  | ChoosingColor
  | ChoosingSurface
  | ChoosingBacksplash;
type Choosing = { choice: Choice | null; onChoice: (choice: Choice | null) => void };
export type Decorating = Choosing & { coats: Coat[]; editor: Editor | null };
export type Editing = Choosing & { editor: Editor; aimedAt: RefObject<PaintTarget | null> };

export const CHOOSING_COLOR: ChoosingColor = { step: "colors", target: null, place: null, trying: null };

export function chooseSurface(surface: NamedSurface | null): ChoosingSurface {
  return { step: "surfaces", target: surface?.target ?? null, surface };
}

export function isAsking(choice: Choice | null): boolean {
  return choice !== null && choice.step !== "surfaces";
}

export function isPointing({ editor, choice }: Editing): boolean {
  return editor.isOn || choice !== null;
}
