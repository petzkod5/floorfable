import { itemAt } from "../item-at.ts";
import { boundsOf, edgesOf } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { between, spanOf } from "../plan/path.ts";
import type { Point } from "../plan/path.ts";
import { wound } from "./cut.ts";
import type { Face } from "./faces.ts";

type Halves = { inside: Face; outside: Face };
type Measure = (point: Point) => number;

const TOO_THIN = 1e-4;

export function cutFaces(faces: Face[], convexHoles: Spot[][]): Face[] {
  let left = faces;
  for (const hole of convexHoles) {
    left = left.flatMap((face) => cutFace(face, hole));
  }
  return left;
}

export function cutBelow(faces: Face[], height: number, convexHoles: Spot[][]): Face[] {
  return faces.flatMap((face) => {
    const { inside: above, outside: below } = split(face, ({ y }) => y - height);
    const left = cutFaces([below], convexHoles);
    return left[0] === below ? [face] : [above, ...left].filter((piece) => !isTooThin(piece));
  });
}

function cutFace(face: Face, hole: Spot[]): Face[] {
  if (!mayTouch(face, hole)) {
    return [face];
  }
  const kept: Face[] = [];
  let left = face;
  for (const edge of edgesOf(wound(hole))) {
    const { inside, outside } = split(left, (point) => sideOf(point, edge));
    if (isTooThin(inside)) {
      return [face];
    }
    if (!isTooThin(outside)) {
      kept.push(outside);
    }
    left = inside;
  }
  return kept;
}

function split(face: Face, measure: Measure): Halves {
  const halves: Halves = { inside: [], outside: [] };
  for (const [index, point] of face.entries()) {
    const next = itemAt(face, (index + 1) % face.length);
    const side = measure(point);
    const nextSide = measure(next);
    if (side >= 0) {
      halves.inside.push(point);
    }
    if (side <= 0) {
      halves.outside.push(point);
    }
    if (side * nextSide < 0) {
      const crossing = between(point, next, side / (side - nextSide));
      halves.inside.push(crossing);
      halves.outside.push(crossing);
    }
  }
  return halves;
}

function sideOf({ x, z }: Spot, { start, end }: Segment): number {
  return (end.x - start.x) * (z - start.z) - (end.z - start.z) * (x - start.x);
}

function isTooThin(face: Face): boolean {
  return areaOf(face) < TOO_THIN;
}

function areaOf(face: Face): number {
  const total = { x: 0, y: 0, z: 0 };
  const [first, ...others] = face;
  if (!first) {
    return 0;
  }
  for (const [index, point] of others.slice(1).entries()) {
    const across = minus(itemAt(others, index), first);
    const along = minus(point, first);
    total.x += across.y * along.z - across.z * along.y;
    total.y += across.z * along.x - across.x * along.z;
    total.z += across.x * along.y - across.y * along.x;
  }
  return spanOf({ x: 0, y: 0, z: 0 }, total) / 2;
}

function minus(point: Point, from: Point): Point {
  return { x: point.x - from.x, y: point.y - from.y, z: point.z - from.z };
}

function mayTouch(face: Face, hole: Spot[]): boolean {
  const first = boundsOf(face);
  const second = boundsOf(hole);
  const isBeside = first.left >= second.right || second.left >= first.right;
  return !isBeside && first.top < second.bottom && second.top < first.bottom;
}
