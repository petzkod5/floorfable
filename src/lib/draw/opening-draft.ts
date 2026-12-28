import { middleOf } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { fromFixedEnd } from "./move-wall-end.ts";
import { nearestWall, USUAL_WIDTH } from "./place-in-wall.ts";
import type { WantedOpening } from "./place-in-wall.ts";
import type { DrawnOpening, Sketch } from "./sketch.ts";
import { alongLine, gapToLine, lengthOf, partOfLine, spotAlong } from "./spans.ts";
import { nearestStretch, stretchesOf } from "./wall-stretches.ts";

export type OpeningDraft =
  | { kind: "opening"; opening: DrawnOpening["kind"]; at: Spot }
  | { kind: "opening-move"; from: DrawnOpening; to: Spot; width: number }
  | { kind: "opening-end"; from: DrawnOpening; end: Spot; width: number };
export type OpeningSnapping = { step: number; reach: number };

const SAME_SIZE = 0.01;
const LEAST_GAP = 0.02;

export function wantedOf(draft: OpeningDraft): Pick<WantedOpening, "kind" | "at" | "width"> {
  if (draft.kind === "opening") {
    return { kind: draft.opening, at: draft.at, width: USUAL_WIDTH[draft.opening] };
  }
  const { from, width } = draft;
  return draft.kind === "opening-move"
    ? { kind: from.kind, at: draft.to, width }
    : { kind: from.kind, at: spotAlong(fromFixedEnd(from, draft.end), width / 2), width };
}

export function lineWanted(sketch: Sketch, draft: OpeningDraft): Segment | null {
  const { at, width } = wantedOf(draft);
  const wall = nearestWall(at, sketch.walls, draft.kind === "opening" ? undefined : draft.from);
  if (!wall) {
    return null;
  }
  const middle = alongLine(wall, at);
  return partOfLine(wall, { from: middle - width / 2, to: middle + width / 2 });
}

export function findPlaced(
  { openings }: Pick<Sketch, "openings">,
  { kind, at, width }: Pick<WantedOpening, "kind" | "at" | "width">,
): DrawnOpening | null {
  const [nearest] = openings
    .filter((one) => one.kind === kind && Math.abs(lengthOf(one) - width) < SAME_SIZE)
    .toSorted((first, second) => gapToLine(first, at) - gapToLine(second, at));
  return nearest ?? null;
}

export function gapsBeside(sketch: Pick<Sketch, "walls" | "rooms">, opening: Segment): Segment[] {
  const wall = nearestStretch(stretchesOf(sketch), middleOf(opening));
  if (!wall) {
    return [];
  }
  const ends = [alongLine(wall.line, opening.start), alongLine(wall.line, opening.end)];
  return [
    { from: 0, to: Math.min(...ends) },
    { from: Math.max(...ends), to: lengthOf(wall.line) },
  ]
    .filter(({ from, to }) => to - from > LEAST_GAP)
    .map((span) => partOfLine(wall.line, span));
}

export function dragOpening(sketch: Sketch, opening: Segment, { start, now }: { start: Spot; now: Spot }): Spot {
  const middle = middleOf(opening);
  const isInSameWall = nearestWall(now, sketch.walls, opening) === nearestWall(middle, sketch.walls, opening);
  return isInSameWall ? { x: middle.x + now.x - start.x, z: middle.z + now.z - start.z } : now;
}

export function snapOpening(sketch: Sketch, at: Spot, width: number, { step, reach }: OpeningSnapping): Spot {
  const wall = nearestStretch(stretchesOf(sketch), at);
  if (!wall) {
    return at;
  }
  const middle = lengthOf(wall.line) / 2;
  const along = alongLine(wall.line, at);
  const gap = Math.round((along - width / 2) / step) * step;
  return spotAlong(wall.line, Math.abs(along - middle) < reach ? middle : gap + width / 2);
}

export function widthTo(opening: Segment, end: Spot, now: Spot): number {
  return Math.max(0, alongLine(fromFixedEnd(opening, end), now));
}
