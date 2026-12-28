import { BufferAttribute } from "three";
import type { BufferGeometry, Color } from "three";

import { itemAt } from "../../../lib/item-at.ts";
import type { Triple } from "./chart.ts";

export type Patch = {
  facing: Triple;
  triangles: number[];
  spacing: number;
  isSolid: boolean;
  blocksLight: boolean;
  reach: number;
  paint: Color | null;
};

const FINEST = 0.4;
export const LIGHT_SPOT = "lightSpot";
const known = new WeakMap<BufferGeometry, Patch[]>();

export function patchesOf(shape: BufferGeometry): Patch[] {
  return known.get(shape) ?? [];
}

export function setPatches(shape: BufferGeometry, patches: Patch[]): BufferGeometry {
  const { count } = shape.getAttribute("position");
  known.set(shape, patches);
  return shape.setAttribute(LIGHT_SPOT, new BufferAttribute(new Float32Array(count * 2), 2));
}

export function withoutPatches(shape: BufferGeometry): BufferGeometry {
  known.delete(shape);
  return shape;
}

export function patchOver(facing: Triple, triangles: number[]): Patch {
  return { facing, triangles, spacing: FINEST, isSolid: true, blocksLight: true, reach: Infinity, paint: null };
}

export function allTriangles(shape: BufferGeometry): number[] {
  const corners = shape.index?.count ?? shape.getAttribute("position").count;
  return Array.from({ length: corners / 3 }, (_, triangle) => triangle);
}

export function cornersOf(shape: BufferGeometry, triangle: number): number[] {
  return [0, 1, 2].map((corner) => shape.index?.getX(triangle * 3 + corner) ?? triangle * 3 + corner);
}

export function placesOf(shape: BufferGeometry, triangle: number): Triple[] {
  const position = shape.getAttribute("position");
  return cornersOf(shape, triangle).map((corner) => [
    position.getX(corner),
    position.getY(corner),
    position.getZ(corner),
  ]);
}

export function facingOf(shape: BufferGeometry, triangle: number): Triple {
  const normal = shape.getAttribute("normal");
  const corner = itemAt(cornersOf(shape, triangle), 0);
  return [normal.getX(corner), normal.getY(corner), normal.getZ(corner)];
}
