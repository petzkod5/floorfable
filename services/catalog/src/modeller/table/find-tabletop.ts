import { itemAt } from "../../item-at.ts";
import { boundsOf, facesOf, keepUsedVertices } from "../mesh/mesh.ts";
import type { Face, Mesh, Triangle } from "../mesh/mesh.ts";
import { seeFromAbove } from "../photo/see-from-above.ts";
import { sumOf } from "../tally.ts";

export type Tabletop = { height: number; surface: Mesh };
type Level = { triangle: Triangle; area: number; height: number };

const FACING_UP = 0.95;
const LAYER = 0.01;
const UNEVEN = 0.015;
const MIN_SHARE_OF_WIDEST = 0.5;
const MIN_SHARE_OF_FOOTPRINT = 0.25;
const SHARE_ABOVE = 0.25;

export function findTabletop(mesh: Mesh): Tabletop | null {
  const { min, size } = boundsOf(mesh);
  const step = longestOf(mesh) * LAYER;
  const levels = levelsOf(mesh);
  const footprint = size.x * size.z;
  const slabs = Array.from({ length: Math.ceil(size.y / step) }, (_, index) => {
    const bottom = min.y + (index - 1) * step;
    return levels.filter(({ height }) => height >= bottom && height <= bottom + 2 * step);
  })
    .filter((slab) => sumOf(slab, ({ area }) => area) >= footprint * MIN_SHARE_OF_FOOTPRINT)
    .map((slab) => ({ slab, covered: seeFromAbove(surfaceOf(mesh, slab)).area }));
  const widest = Math.max(footprint * MIN_SHARE_OF_FOOTPRINT, ...slabs.map(({ covered }) => covered));
  const top = slabs.findLast(({ covered }) => covered >= widest * MIN_SHARE_OF_WIDEST);
  if (!top) {
    return null;
  }
  const height = heightOf(top.slab);
  const uneven = unevennessOf(mesh);
  const around = levels.filter((level) => Math.abs(level.height - height) <= uneven);
  return { height, surface: surfaceOf(mesh, around) };
}

export function unevennessOf(mesh: Mesh): number {
  return longestOf(mesh) * UNEVEN;
}

function surfaceOf(mesh: Mesh, levels: readonly Level[]): Mesh {
  return keepUsedVertices({ ...mesh, triangles: levels.map(({ triangle }) => triangle) });
}

export function longestOf(mesh: Mesh): number {
  const { x, y, z } = boundsOf(mesh).size;
  return Math.max(x, y, z);
}

function levelsOf(mesh: Mesh): Level[] {
  const faces = facesOf(mesh);
  return mesh.triangles.flatMap((triangle, index) => {
    const { normal, area }: Face = itemAt(faces, index);
    const height = sumOf(triangle, (corner) => itemAt(mesh.vertices, corner).point.y) / 3;
    return normal.y > FACING_UP ? [{ triangle, area, height }] : [];
  });
}

function heightOf(slab: readonly Level[]): number {
  let left = sumOf(slab, ({ area }) => area) * SHARE_ABOVE;
  const falling = slab.toSorted((one, other) => other.height - one.height);
  const reached = falling.find(({ area }) => {
    left -= area;
    return left <= 0;
  });
  return reached?.height ?? 0;
}
