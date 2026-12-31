import type { Sketch } from "../../../lib/draw/sketch.ts";
import { snapWallEnd, snapWallShift, snappingToWalls } from "../../../lib/draw/snap-walls.ts";
import type { WallSnapping } from "../../../lib/draw/snap-walls.ts";
import type { WallDraft } from "../../../lib/draw/wall-draft.ts";
import { distance } from "../../../lib/plan/geometry.ts";
import type { Segment, Spot } from "../../../lib/plan/geometry.ts";
import type { Stroke } from "./draft-from.ts";
import { STEP } from "./steps.ts";

type SnapWish = Pick<Stroke, "isFree" | "units" | "reach">;

const UNSNAPPED: WallSnapping = { ends: [], lines: [], step: 0.001, reach: 0 };
const SAME_SPOT = 0.02;

export function moveWallBy(sketch: Sketch, line: Segment, stroke: Stroke): WallDraft | null {
  const { start, now } = stroke;
  const by = { x: now.x - start.x, z: now.z - start.z };
  const sideways = snapWallShift(line, by, snappingFor(sketch, stroke));
  return Math.hypot(sideways.x, sideways.z) < SAME_SPOT / 2 ? null : { kind: "wall-move", line, by: sideways };
}

export function moveEndTo(sketch: Sketch, line: Segment, stroke: Stroke): WallDraft {
  const snapping = snappingFor(sketch, stroke);
  const ends = snapping.ends.filter((end) => distance(end, line.end) > SAME_SPOT);
  return { kind: "wall-end", line, to: snapWallEnd(stroke.now, line.start, { ...snapping, ends }) };
}

export function newWallAlong(sketch: Sketch, stroke: Stroke): WallDraft {
  const snapping = snappingFor(sketch, stroke);
  const start: Spot = snapWallEnd(stroke.start, null, snapping);
  return { kind: "new-wall", line: { start, end: snapWallEnd(stroke.now, start, snapping) } };
}

export function snappingFor(sketch: Sketch, { isFree, units, reach }: SnapWish): WallSnapping {
  return isFree ? UNSNAPPED : snappingToWalls(sketch, { step: STEP[units], reach });
}
