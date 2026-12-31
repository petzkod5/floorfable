import { edgesOf } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import type { DrawnWall, Sketch } from "./sketch.ts";
import {
  acrossLine,
  alongLine,
  areParallel,
  crossingOf,
  gapToLine,
  lengthOf,
  partOfLine,
  sineBetween,
} from "./spans.ts";
import { edgesBeside, NEAR, snapToCrossing } from "./wall-stretches.ts";
import type { Stretch } from "./wall-stretches.ts";

export type Shift = { from: Segment; to: Segment; by: Spot };

const STEEP_ENOUGH = 0.35;

export function runOf({ walls, rooms }: Sketch, { wall, line }: Stretch): Segment {
  const reaches = edgesBeside(line, rooms).map((edge) => {
    const ends = [alongLine(line, edge.start), alongLine(line, edge.end)];
    return { from: Math.min(...ends), to: Math.max(...ends) };
  });
  const others = walls.filter((other) => other !== wall);
  const from = Math.max(...reaches.map((reach) => reach.from));
  const to = Math.min(...reaches.map((reach) => reach.to));
  return reaches.length === 0
    ? wall
    : partOfLine(line, { from: snapToCrossing(line, from, others), to: snapToCrossing(line, to, others) });
}

export function shiftRun(run: Segment, by: Spot, { walls, rooms }: Sketch): Shift {
  const across = acrossLine(run);
  const reach = by.x * across.x + by.z * across.z;
  const sideways = away({ x: 0, z: 0 }, across, reach);
  const moved = { start: away(run.start, sideways, 1), end: away(run.end, sideways, 1) };
  const guides = [...walls, ...rooms.flatMap(({ corners }) => edgesOf(corners))];
  const slide = (end: Spot, straight: Spot): Spot => {
    const [steepest] = guides
      .filter((guide) => lengthOf(guide) > NEAR && gapToLine(guide, end) < NEAR)
      .toSorted((first, second) => Math.abs(sineBetween(second, run)) - Math.abs(sineBetween(first, run)));
    return steepest && Math.abs(sineBetween(steepest, run)) > STEEP_ENOUGH
      ? away(crossingOf(moved, steepest), awayFrom(crossingOf(run, steepest), end), 1)
      : straight;
  };
  return {
    from: run,
    to: { start: slide(run.start, moved.start), end: slide(run.end, moved.end) },
    by: sideways,
  };
}

export function shiftSpot(spot: Spot, { from, to, by }: Shift): Spot {
  const along = alongLine(from, spot);
  if (along < NEAR) {
    return away(spot, awayFrom(from.start, to.start), 1);
  }
  return along > lengthOf(from) - NEAR ? away(spot, awayFrom(from.end, to.end), 1) : away(spot, by, 1);
}

export function reachLine(wall: DrawnWall, end: Spot, { from, to }: Shift): Spot | null {
  const along = alongLine(from, end);
  const isAtRun = along > -NEAR && along < lengthOf(from) + NEAR && gapToLine(from, end) < NEAR;
  return isAtRun && !areParallel(wall, from) ? crossingOf(wall, to) : null;
}

export function snapSpan(line: Segment, { from, to }: { from: number; to: number }): { from: number; to: number } {
  const length = lengthOf(line);
  return { from: from < NEAR ? 0 : from, to: to > length - NEAR ? length : to };
}

function awayFrom(from: Spot, to: Spot): Spot {
  return { x: to.x - from.x, z: to.z - from.z };
}
