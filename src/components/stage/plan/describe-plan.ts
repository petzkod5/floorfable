import type { Level } from "../../../lib/house/level.ts";
import { describeSpot } from "../../../lib/house/tour.ts";
import { placeOf } from "../../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange } from "../../../lib/plan/furniture/arrange.ts";
import { nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import { formatStep } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { STEP } from "./use-step-keys.ts";

type Labelled = { floor: FloorToArrange; misplaced: Set<string>; units: Units };

export function describePieces(level: Level, { floor, misplaced, units }: Labelled): string[] {
  return floor.onShow.pieces.map((piece) => {
    const where = describeSpot(level, placeOf(piece, floor).at);
    return [nameOf(piece, units), where, misplaced.has(piece.id) ? "in a bad place" : null].filter(Boolean).join(", ");
  });
}

export function describePlan(rooms: number, pieces: number, units: Units): string {
  const size = `${rooms} ${rooms === 1 ? "room" : "rooms"}`;
  if (pieces === 0) {
    return size;
  }
  const step = formatStep(STEP, units);
  return `${size} and ${pieces} ${pieces === 1 ? "piece" : "pieces"} of furniture. On a piece, the arrow keys move it ${step}, comma and period turn it, Delete removes it, Enter goes to its buttons and Escape lets it go.`;
}

export function describeKeys(hasPieces: boolean): string {
  const furniture = hasPieces ? " Tab goes to the furniture." : "";
  return `The arrow keys, or W, A, S and D, walk and turn you.${furniture} Escape and then Tab leaves the plan.`;
}
