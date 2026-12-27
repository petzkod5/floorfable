import type { Segment, Spot } from "../plan/geometry.ts";
import { distance, edgesOf } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import type { Sketch } from "./sketch.ts";
import { acrossLine, alongLine, besideLine, gapToLine, spotAlong } from "./spans.ts";

export type WallSnapping = { ends: Spot[]; lines: Segment[]; step: number; reach: number };

const SAME_LINE = 0.02;

export function snappingToWalls(
  { walls, rooms }: Pick<Sketch, "walls" | "rooms">,
  { step, reach }: Pick<WallSnapping, "step" | "reach">,
): WallSnapping {
  const ends = [...walls.flatMap(({ start, end }) => [start, end]), ...rooms.flatMap(({ corners }) => corners)];
  return { ends, lines: [...walls, ...rooms.flatMap(({ corners }) => edgesOf(corners))], step, reach };
}

export function snapWallEnd(spot: Spot, from: Spot | null, snapping: WallSnapping): Spot {
  const { reach } = snapping;
  const ends = from ? snapping.ends.filter((end) => distance(end, from) > reach) : snapping.ends;
  return (
    nearestOf(ends, (one) => distance(one, spot), reach) ??
    snapToSlanted(spot, snapping) ??
    snapToAxes(spot, from, { ...snapping, ends })
  );
}

function snapToSlanted(spot: Spot, { lines, step, reach }: WallSnapping): Spot | undefined {
  const line = nearestOf(
    lines.filter((one) => isSlanted(one)),
    (one) => gapToLine(one, spot),
    reach,
  );
  return line && spotAlong(line, toStep(alongLine(line, spot), step));
}

function snapToAxes(spot: Spot, from: Spot | null, snapping: WallSnapping): Spot {
  const { ends, reach } = snapping;
  const across = nearestOf(ends, (one) => Math.abs(one.x - spot.x), reach);
  const down = nearestOf(ends, (one) => Math.abs(one.z - spot.z), reach);
  return {
    x: across?.x ?? besideAxis(spot.x, from?.x, snapping),
    z: down?.z ?? besideAxis(spot.z, from?.z, snapping),
  };
}

export function snapWallShift(line: Segment, by: Spot, { ends, step, reach }: WallSnapping): Spot {
  const across = acrossLine(line);
  const wanted = by.x * across.x + by.z * across.z;
  const besides = ends.map((end) => besideLine(line, end)).filter((beside) => Math.abs(beside) > SAME_LINE);
  const reached = nearestOf(besides, (beside) => Math.abs(beside - wanted), Math.min(reach, Math.abs(wanted)));
  return away({ x: 0, z: 0 }, across, reached ?? toStep(wanted, step));
}

function besideAxis(place: number, from: number | undefined, { step, reach }: WallSnapping): number {
  if (from === undefined) {
    return toStep(place, step);
  }
  return Math.abs(place - from) < reach ? from : from + toStep(place - from, step);
}

function isSlanted({ start, end }: Segment): boolean {
  return Math.min(Math.abs(end.x - start.x), Math.abs(end.z - start.z)) > SAME_LINE;
}

function nearestOf<Thing>(things: Thing[], farness: (thing: Thing) => number, reach: number): Thing | undefined {
  let nearest: Thing | undefined;
  let least = reach;
  for (const thing of things) {
    const far = farness(thing);
    if (far < least) {
      nearest = thing;
      least = far;
    }
  }
  return nearest;
}

function toStep(value: number, step: number): number {
  return Math.round(value / step) * step;
}
