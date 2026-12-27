import type { Spot } from "../plan/geometry.ts";
import type { Drawn } from "./draw-rooms.ts";
import { fromFixedEnd, moveWallEnd } from "./move-wall-end.ts";
import { moveRun } from "./move-wall.ts";
import type { Sketch } from "./sketch.ts";
import { acrossLine, alongLine, areParallel, gapToLine, lengthOf, spotAlong } from "./spans.ts";
import { runOf } from "./wall-run.ts";
import { edgesBeside, NEAR, stretchesOf } from "./wall-stretches.ts";
import type { Stretch } from "./wall-stretches.ts";

export function resizeWall(sketch: Sketch, stretch: Stretch, { end, length }: { end: Spot; length: number }): Drawn {
  const line = fromFixedEnd(stretch.line, end);
  const to = spotAlong(line, length);
  const [crossing, ...others] = stretchesOf(sketch).filter(
    (other) =>
      other.wall !== stretch.wall &&
      !areParallel(other.line, line) &&
      gapToLine(other.line, line.end) < NEAR &&
      edgesBeside(other.line, sketch.rooms).length > 0,
  );
  if (!crossing || edgesBeside(line, sketch.rooms).length === 0) {
    return moveWallEnd(sketch, stretch, { end: line.end, to });
  }
  const run = runOf(sketch, crossing);
  const reach = [run, ...others.map((other) => runOf(sketch, other))]
    .flatMap(({ start, end: far }) => [start, far])
    .map((spot) => alongLine(run, spot));
  const whole = { start: spotAlong(run, Math.min(...reach)), end: spotAlong(run, Math.max(...reach)) };
  const across = acrossLine(run);
  const sideways = (to.x - line.end.x) * across.x + (to.z - line.end.z) * across.z;
  const by = { x: across.x * sideways, z: across.z * sideways };
  return lengthOf(whole) > 0 ? moveRun(sketch, whole, by) : moveWallEnd(sketch, stretch, { end: line.end, to });
}
