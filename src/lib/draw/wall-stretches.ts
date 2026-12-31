import { distance, edgesOf, middleOf } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { isIndoors } from "./between-rooms.ts";
import type { DrawnRoom, DrawnWall, Sketch } from "./sketch.ts";
import {
  alongLine,
  areParallel,
  crossingOf,
  gapToLine,
  lengthOf,
  longerThan,
  partOfLine,
  shadowOn,
  spotAlong,
} from "./spans.ts";

export type Stretch = { wall: DrawnWall; line: Segment };

export const NEAR = 0.35;
const BESIDE = 0.3;
const FARTHEST = 0.5;
const AS_NEAR = 0.05;

export function stretchesOf(sketch: Pick<Sketch, "walls" | "rooms">): Stretch[] {
  return sketch.walls.flatMap((wall) => {
    const stops = [0, ...cutsIn(wall, sketch), lengthOf(wall)];
    return stops.slice(1).map((to, index) => ({ wall, line: partOfLine(wall, { from: stops[index] ?? 0, to }) }));
  });
}

export function stretchAt(sketch: Pick<Sketch, "walls" | "rooms">, at: Spot): Stretch | null {
  return nearestStretch(stretchesOf(sketch), at);
}

export function nearestStretch(stretches: Stretch[], at: Spot, reach = FARTHEST): Stretch | null {
  const gaps = stretches
    .map((stretch) => ({ stretch, gap: gapToLine(stretch.line, at), far: distance(middleOf(stretch.line), at) }))
    .filter(({ gap }) => gap <= reach);
  const least = Math.min(...gaps.map(({ gap }) => gap));
  const [nearest] = gaps.filter(({ gap }) => gap < least + AS_NEAR).toSorted((first, second) => first.far - second.far);
  return nearest?.stretch ?? null;
}

export function edgesBeside(line: Segment, rooms: DrawnRoom[]): Segment[] {
  return rooms
    .filter((room) => isIndoors(room))
    .flatMap(({ corners }) => edgesOf(corners))
    .filter((edge) => shadowOn(line, edge, BESIDE).some(longerThan(Math.min(NEAR, lengthOf(line) / 2))));
}

export function snapToCrossing(line: Segment, at: number, walls: Segment[]): number {
  const spot = spotAlong(line, at);
  const [nearest] = walls
    .filter((other) => !areParallel(other, line) && gapToLine(other, spot) < NEAR)
    .map((other) => alongLine(line, crossingOf(line, other)))
    .filter((along) => Math.abs(along - at) < NEAR)
    .toSorted((first, second) => Math.abs(first - at) - Math.abs(second - at));
  return nearest ?? at;
}

function cutsIn(wall: DrawnWall, { walls, rooms }: Pick<Sketch, "walls" | "rooms">): number[] {
  const length = lengthOf(wall);
  const ends = edgesBeside(wall, rooms)
    .flatMap((edge) => shadowOn(wall, edge, BESIDE))
    .flatMap(({ from, to }) => [from, to])
    .map((at) => snapToCrossing(wall, at, walls))
    .filter((at) => at > NEAR && at < length - NEAR)
    .toSorted((first, second) => first - second);
  return ends.filter((at, index) => index === 0 || at - (ends[index - 1] ?? 0) > NEAR);
}
