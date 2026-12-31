import { shiftBy } from "../../../lib/draw/free-place.ts";
import type { Sketch } from "../../../lib/draw/sketch.ts";
import type { FloorArea, LaidFloor } from "../../../lib/plan/flooring/flooring.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";

export type AreaOnPlan = FloorArea & { name: string };
export type AreaDraft =
  | { kind: "new"; corners: Spot[]; isOpen?: true }
  | { kind: "move"; area: string; by: Spot }
  | { kind: "reshape"; area: string; corners: Spot[] };
export type BuiltAreas = { flooring: LaidFloor[]; refusal: null } | { flooring: null; refusal: string };
export type Areas = {
  tool: "draw" | "edit";
  sketch: Sketch;
  all: AreaOnPlan[];
  chosen: AreaOnPlan | null;
  corner: number | null;
  added: string | null;
  onChoose: (area: string | null, corner?: number | null) => void;
  onDraw: (draft: AreaDraft) => void;
  onRemove: (area: string) => void;
  onLeave: () => void;
  onSay: (text: string) => void;
  build: (draft: AreaDraft) => BuiltAreas;
};

export function cornersOfDraft(draft: AreaDraft, all: AreaOnPlan[]): Spot[] {
  if (draft.kind !== "move") {
    return draft.corners;
  }
  return shiftBy(all.find(({ id }) => id === draft.area)?.corners ?? [], draft.by);
}

export function withAreas({ sketch, all }: Pick<Areas, "sketch" | "all">, moving: string | null): Sketch {
  const others = all.filter(({ id }) => id !== moving);
  const outlines = others.map(({ name, corners }) => ({ name, kind: "other" as const, corners }));
  return { ...sketch, rooms: [...sketch.rooms, ...outlines] };
}

export function focusOnArea(board: HTMLElement | null, area: string, corner: number | null = null): void {
  const wanted = `[data-area="${CSS.escape(area)}"]`;
  const mark = corner === null ? `${wanted}:not([data-corner])` : `${wanted}[data-corner="${corner}"]`;
  board?.querySelector<SVGElement>(mark)?.focus({ preventScroll: true });
}
