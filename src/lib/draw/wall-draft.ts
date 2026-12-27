import { middleOf } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import type { Sketch } from "./sketch.ts";
import { acrossLine, areParallel, gapToLine, lengthOf, spotAlong } from "./spans.ts";
import { NEAR, nearestStretch, stretchesOf } from "./wall-stretches.ts";

export type WallDraft =
  | { kind: "wall-move"; line: Segment; by: Spot }
  | { kind: "wall-end"; line: Segment; to: Spot }
  | { kind: "new-wall"; line: Segment };

type WallSide = { label: string; end: Spot };

const STANDING_STILL = 0.001;

export function lineOfDraft(draft: WallDraft): Segment {
  const { start, end } = draft.line;
  if (draft.kind === "wall-move") {
    return { start: away(start, draft.by, 1), end: away(end, draft.by, 1) };
  }
  return draft.kind === "wall-end" ? { start, end: draft.to } : draft.line;
}

export function measureOf(draft: WallDraft): number {
  return draft.kind === "wall-move" ? Math.hypot(draft.by.x, draft.by.z) : lengthOf(lineOfDraft(draft));
}

export function withMeasure(draft: WallDraft, meters: number): WallDraft {
  const now = measureOf(draft);
  if (now < STANDING_STILL) {
    return draft;
  }
  if (draft.kind === "wall-move") {
    return { ...draft, by: { x: (draft.by.x / now) * meters, z: (draft.by.z / now) * meters } };
  }
  const line = lineOfDraft(draft);
  const end = spotAlong(line, meters);
  return draft.kind === "wall-end" ? { ...draft, to: end } : { ...draft, line: { ...line, end } };
}

export function shiftSideways(line: Segment, meters: number): WallDraft {
  const across = acrossLine(line);
  return { kind: "wall-move", line, by: { x: across.x * meters, z: across.z * meters } };
}

export function linesBeside(sketch: Pick<Sketch, "walls" | "rooms">, line: Segment): Segment[] {
  const stretches = stretchesOf(sketch);
  const own = nearestStretch(stretches, middleOf(line));
  if (!own) {
    return [];
  }
  const meeting = stretches.filter(
    (other) =>
      !areParallel(other.line, own.line) &&
      [own.line.start, own.line.end].some((end) => gapToLine(other.line, end) < NEAR) &&
      [other.line.start, other.line.end].some((end) => gapToLine(own.line, end) < NEAR),
  );
  return [own.line, ...meeting.map((other) => other.line)];
}

export function sidesOfWall({ start, end }: Segment): [WallSide, WallSide] {
  const isAcross = Math.abs(end.x - start.x) >= Math.abs(end.z - start.z);
  const isForward = isAcross ? end.x > start.x : end.z > start.z;
  const [first, last] = isForward ? [start, end] : [end, start];
  return [
    { label: isAcross ? "Left" : "Top", end: first },
    { label: isAcross ? "Right" : "Bottom", end: last },
  ];
}
