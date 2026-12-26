import type { RefObject } from "react";

import type { Place } from "../../../lib/plan/furniture/arrange.ts";
import type { Size } from "../../../lib/plan/furniture/catalog.ts";
import { clamp } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { pixelAt } from "./plan-scale.ts";
import type { PlanScale } from "./plan-scale.ts";
import { transformOf } from "./shapes.ts";
import type { Verdict } from "./take-hold.ts";

export type HeldMarks = {
  board: RefObject<HTMLElement | null>;
  outline: RefObject<SVGGElement | null>;
  tools: RefObject<HTMLDivElement | null>;
};
type Held = { id: string; size: Size; place: Place; verdict: Verdict | null; isDragged: boolean };

export const TO_TURN_HANDLE = 24;
const PAST_THE_HANDLE = 40;
const HALF_TOOLS = { width: 100, height: 20 };

export function markOf(board: HeldMarks["board"], id: string): SVGElement | null {
  return board.current?.querySelector<SVGElement>(`[data-piece="${CSS.escape(id)}"]`) ?? null;
}

export function markHeld({ board, outline, tools }: HeldMarks, held: Held, scale: PlanScale): void {
  const { id, size, place, verdict, isDragged } = held;
  markOf(board, id)?.toggleAttribute("data-lifted", verdict !== null);
  if (outline.current) {
    outline.current.setAttribute("transform", transformOf(place));
    outline.current.dataset["verdict"] = verdict ?? "";
  }
  if (tools.current) {
    const { x, y } = besidePiece(place.at, size, scale);
    tools.current.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    tools.current.toggleAttribute("data-away", isDragged);
  }
}

export function markNew(outline: SVGGElement | null, place: Place | null, verdict: Verdict): void {
  outline?.toggleAttribute("data-away", place === null);
  if (outline && place) {
    outline.setAttribute("transform", transformOf(place));
    outline.dataset["verdict"] = verdict;
  }
}

function besidePiece(at: Spot, { width, depth }: Size, scale: PlanScale): { x: number; y: number } {
  const { x, y } = pixelAt(scale, at);
  const toCorner = (Math.hypot(width, depth) / 2) * scale.pixelsPerMeter;
  const toHandle = (depth / 2) * scale.pixelsPerMeter + TO_TURN_HANDLE;
  const reach = Math.max(toCorner, toHandle) + PAST_THE_HANDLE;
  const isRoomAbove = y - reach >= HALF_TOOLS.height;
  return {
    x: clamp(x, HALF_TOOLS.width, scale.width - HALF_TOOLS.width),
    y: clamp(isRoomAbove ? y - reach : y + reach, HALF_TOOLS.height, scale.height - HALF_TOOLS.height),
  };
}
