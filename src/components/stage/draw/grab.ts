import type { DrawnOpening } from "../../../lib/draw/sketch.ts";
import { gapToLine, lengthOf } from "../../../lib/draw/spans.ts";
import { nearestStretch } from "../../../lib/draw/wall-stretches.ts";
import type { Stretch } from "../../../lib/draw/wall-stretches.ts";
import { distance, isInside } from "../../../lib/plan/geometry.ts";
import type { Segment, Spot } from "../../../lib/plan/geometry.ts";
import type { Drawing } from "./drawing.ts";

export type Grab =
  | { kind: "opening-end"; opening: DrawnOpening; end: Spot }
  | { kind: "opening"; opening: DrawnOpening }
  | { kind: "end"; line: Segment }
  | { kind: "wall"; wall: Stretch }
  | { kind: "room"; room: number }
  | null;

const PARTS_TO_GRAB = 3;

export function grabAt(drawing: Pick<Drawing, "sketch" | "walls" | "openings">, spot: Spot, reach: number): Grab {
  const { sketch, walls, openings } = drawing;
  const opening = grabOpening(openings, spot, reach);
  if (opening) {
    return opening;
  }
  const line = walls.chosen && lineTo(walls.chosen.line, spot, reach);
  if (line) {
    return { kind: "end", line };
  }
  const wall = nearestStretch(walls.all, spot, reach);
  if (wall) {
    return { kind: "wall", wall };
  }
  const room = sketch.rooms.findIndex(({ corners }) => isInside(spot, corners));
  return room === -1 ? null : { kind: "room", room };
}

function grabOpening({ all, chosen }: Drawing["openings"], spot: Spot, reach: number): Grab {
  const line = chosen && lineTo(chosen, spot, Math.min(reach, lengthOf(chosen) / PARTS_TO_GRAB));
  if (line) {
    return { kind: "opening-end", opening: chosen, end: line.end };
  }
  const [nearest] = all
    .filter((opening) => gapToLine(opening, spot) < reach)
    .toSorted((first, second) => gapToLine(first, spot) - gapToLine(second, spot));
  return nearest ? { kind: "opening", opening: nearest } : null;
}

function lineTo({ start, end }: Segment, spot: Spot, reach: number): Segment | null {
  if (distance(end, spot) < reach) {
    return { start, end };
  }
  return distance(start, spot) < reach ? { start: end, end: start } : null;
}
