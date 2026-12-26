import { itemAt } from "../../item-at.ts";
import { distance, edgesOf } from "../geometry.ts";
import type { Spot } from "../geometry.ts";
import type { Opening, Wall } from "../model.ts";
import type { Point } from "../path.ts";
import { distanceAlongWall, distanceToWall, DOOR_TOP, pointOnWall, WALL_HEIGHT, WINDOW_SILL } from "../walls.ts";
import { spotOnFace } from "./stretches.ts";
import type { Stretch } from "./stretches.ts";

export type Edge = { start: Point; end: Point };

const JUST_BEFORE = 0.01;
const TRIM_STEP = 0.02;

export function edgesOfWall(stretches: Stretch[], walls: Wall[]): Edge[] {
  const face = itemAt(stretches, 0);
  const reach = stretches.flatMap((stretch) =>
    [stretch.from, stretch.to].map((along) => distanceAlongWall(spotOnFace(stretch, along), face.wall)),
  );
  const start = spotOnFace(face, Math.min(...reach), JUST_BEFORE);
  const end = spotOnFace(face, Math.max(...reach), JUST_BEFORE);
  return upright(trim(start, end, walls), trim(end, start, walls), { bottom: 0, top: WALL_HEIGHT });
}

export function edgesOfFrame(wall: Wall, { kind, from, to }: Opening): Edge[] {
  const heights = { bottom: kind === "window" ? WINDOW_SILL : 0, top: DOOR_TOP };
  return upright(pointOnWall(wall, from), pointOnWall(wall, to), heights);
}

export function edgesOfCeiling(corners: Spot[]): Edge[] {
  return edgesOf(corners).map(({ start, end }) => ({ start: raise(start, WALL_HEIGHT), end: raise(end, WALL_HEIGHT) }));
}

function trim(end: Spot, toward: Spot, walls: Wall[]): Spot {
  const length = distance(end, toward);
  const step = { x: ((toward.x - end.x) / length) * TRIM_STEP, z: ((toward.z - end.z) / length) * TRIM_STEP };
  let count = 0;
  let spot = end;
  while (count * TRIM_STEP < length / 2 && walls.some((wall) => distanceToWall(spot, wall) < wall.thickness / 2)) {
    count += 1;
    spot = { x: end.x + step.x * count, z: end.z + step.z * count };
  }
  return spot;
}

export function upright(start: Spot, end: Spot, { bottom, top }: Record<"bottom" | "top", number>): Edge[] {
  return [
    { start: raise(start, bottom), end: raise(end, bottom) },
    { start: raise(start, top), end: raise(end, top) },
    { start: raise(start, bottom), end: raise(start, top) },
    { start: raise(end, bottom), end: raise(end, top) },
  ];
}

function raise({ x, z }: Spot, y: number): Point {
  return { x, y, z };
}
