import { MAX_TRIANGLES } from "../../model-contract.ts";
import { isMirrored, movePoint, normalMover } from "./affine.ts";
import type { Affine, Vector } from "./affine.ts";

export type Corner = { point: Vector; normal: Vector; onTexture: readonly [number, number] };
export type Triangle = readonly [number, number, number];
export type Shape = { corners: Corner[]; triangles: Triangle[] };
export type Bounds = { min: Vector; max: Vector };

export const MAX_CORNERS = 3 * MAX_TRIANGLES;

export function moveShape({ corners, triangles }: Shape, affine: Affine): Shape {
  const moveNormal = normalMover(affine);
  const isInsideOut = isMirrored(affine);
  return {
    corners: corners.map(({ point, normal, onTexture }) => ({
      point: movePoint(affine, point),
      normal: moveNormal(normal),
      onTexture,
    })),
    triangles: isInsideOut ? triangles.map(([first, second, third]) => [first, third, second]) : triangles,
  };
}

export function boundsOf({ corners }: Shape): Bounds {
  const min = { x: Infinity, y: Infinity, z: Infinity };
  const max = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const { point } of corners) {
    for (const axis of ["x", "y", "z"] as const) {
      min[axis] = Math.min(min[axis], point[axis]);
      max[axis] = Math.max(max[axis], point[axis]);
    }
  }
  return { min, max };
}

export function sizeOf(shape: Shape): Vector {
  const { min, max } = boundsOf(shape);
  return { x: max.x - min.x, y: max.y - min.y, z: max.z - min.z };
}
