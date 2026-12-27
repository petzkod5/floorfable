import { nearestStretch } from "../../../lib/draw/wall-stretches.ts";
import type { Stretch } from "../../../lib/draw/wall-stretches.ts";
import { distance, isInside } from "../../../lib/plan/geometry.ts";
import type { Segment, Spot } from "../../../lib/plan/geometry.ts";
import type { Drawing } from "./drawing.ts";

export type Grab =
  | { kind: "end"; line: Segment }
  | { kind: "wall"; wall: Stretch }
  | { kind: "room"; room: number }
  | null;

export function grabAt({ sketch, walls }: Pick<Drawing, "sketch" | "walls">, spot: Spot, reach: number): Grab {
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

function lineTo({ start, end }: Segment, spot: Spot, reach: number): Segment | null {
  if (distance(end, spot) < reach) {
    return { start, end };
  }
  return distance(start, spot) < reach ? { start: end, end: start } : null;
}
