import { distance, edgesOf, isInside } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { MOST_CORNERS, crosses } from "./outlines.ts";
import type { DrawnRoom, Sketch } from "./sketch.ts";
import { snapWallEnd } from "./snap-walls.ts";
import type { WallSnapping } from "./snap-walls.ts";
import { gapToLine, lengthOf, spotAlong } from "./spans.ts";

export const FEWEST_CORNERS = 3;
const SAME_CORNER = 0.02;
const BETWEEN_LOOKS = 0.1;
const DEEP_INSIDE = 0.1;

export function sidesOfPath(corners: Spot[]): Segment[] {
  return edgesOf(corners).slice(0, -1);
}

export function snapCorner(spot: Spot, corners: Spot[], snapping: WallSnapping): Spot {
  return snapWallEnd(spot, corners.at(-1) ?? null, {
    ...snapping,
    ends: [...corners, ...snapping.ends],
    lines: [...sidesOfPath(corners), ...snapping.lines],
  });
}

export function isBackAtStart(spot: Spot, corners: Spot[], reach: number): boolean {
  const [first] = corners;
  return first !== undefined && corners.length >= FEWEST_CORNERS && distance(first, spot) < reach;
}

export function findPathFault({ rooms }: Pick<Sketch, "rooms">, corners: Spot[]): string | null {
  const sides = sidesOfPath(corners);
  const last = sides.at(-1);
  if (!last) {
    return null;
  }
  if (corners.length > MOST_CORNERS) {
    return `An outline has at most ${MOST_CORNERS} corners`;
  }
  if (isInTheWay(last, sides.slice(0, -1))) {
    return "The outline would cross itself";
  }
  const other = rooms.find((room) => sides.some((side) => runsThrough(side, room)));
  return other ? `That would overlap ${other.name}` : null;
}

function isInTheWay(side: Segment, before: Segment[]): boolean {
  return before.some((other) => crosses(side, other) || gapToLine(other, side.end) < SAME_CORNER);
}

function runsThrough(side: Segment, { corners }: DrawnRoom): boolean {
  const edges = edgesOf(corners);
  const looks = Math.ceil(lengthOf(side) / BETWEEN_LOOKS);
  return Array.from({ length: looks + 1 }, (_, look) => spotAlong(side, (lengthOf(side) * look) / looks)).some(
    (spot) => isInside(spot, corners) && edges.every((edge) => gapToLine(edge, spot) > DEEP_INSIDE),
  );
}
