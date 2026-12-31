import { itemAt } from "../item-at.ts";
import { edgesOf } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { between, spanOf } from "../plan/path.ts";
import type { Point } from "../plan/path.ts";
import { mayTouch, sideOf, split, wound } from "./cut.ts";
import type { Face } from "./faces.ts";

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
    const { inside: above, outside: below } = split(face, ({ y }) => y - height, between);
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
    const { inside, outside } = split(left, (point) => sideOf(point, edge), between);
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
