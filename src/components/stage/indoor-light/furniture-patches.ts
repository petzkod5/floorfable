import type { BufferGeometry } from "three";

import { itemAt } from "../../../lib/item-at.ts";
import { dot } from "./chart.ts";
import type { Triple } from "./chart.ts";
import { cornersOf, facingOf, patchOver } from "./patches.ts";
import type { Patch } from "./patches.ts";

export type PieceInShape = { angle: number; corners: number; blocksLight?: boolean };

const BETWEEN_POINTS = 0.6;
const BETWEEN_LAYERS = 0.1;
const ON_THE_FLOOR = 0.01;
const SIDES: Triple[] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

const known = new WeakMap<BufferGeometry, Patch[]>();

export function patchesOfModels(placed: { model: BufferGeometry; angle: number }[]): Patch[] {
  let start = 0;
  return placed.flatMap(({ model, angle }) => {
    const first = start;
    start += model.getAttribute("position").count / 3;
    return unturnedPatches(model).map((patch) => ({
      ...patch,
      facing: turned(patch.facing, angle),
      triangles: patch.triangles.map((triangle) => first + triangle),
    }));
  });
}

function unturnedPatches(model: BufferGeometry): Patch[] {
  const patches =
    known.get(model) ?? furniturePatches(model, [{ angle: 0, corners: model.getAttribute("position").count }]);
  known.set(model, patches);
  return patches;
}

export function furniturePatches(shape: BufferGeometry, pieces: PieceInShape[]): Patch[] {
  let start = 0;
  return pieces.flatMap(({ angle, corners, blocksLight = true }) => {
    const first = start;
    start += corners / 3;
    const triangles = Array.from({ length: corners / 3 }, (_, index) => first + index).filter(
      (triangle) => !liesOnFloor(shape, triangle),
    );
    const bySide = Map.groupBy(triangles, (triangle) => sideFacing(turned(facingOf(shape, triangle), -angle)));
    return [...bySide].flatMap(([side, group]) => {
      const facing = turned(side, angle);
      return byDepth(shape, facing, group).map((layer) => ({
        ...patchOver(facing, layer),
        spacing: BETWEEN_POINTS,
        isSolid: false,
        blocksLight,
      }));
    });
  });
}

function liesOnFloor(shape: BufferGeometry, triangle: number): boolean {
  const position = shape.getAttribute("position");
  return cornersOf(shape, triangle).every((corner) => position.getY(corner) < ON_THE_FLOOR);
}

function byDepth(shape: BufferGeometry, facing: Triple, triangles: number[]): number[][] {
  const layers: number[][] = [];
  let deepest = -Infinity;
  const depths = triangles.map((triangle) => ({ triangle, depth: depthOf(shape, facing, triangle) }));
  for (const { triangle, depth } of depths.toSorted((one, other) => one.depth - other.depth)) {
    if (depth - deepest > BETWEEN_LAYERS) {
      layers.push([]);
    }
    layers.at(-1)?.push(triangle);
    deepest = depth;
  }
  return layers;
}

function depthOf(shape: BufferGeometry, facing: Triple, triangle: number): number {
  const position = shape.getAttribute("position");
  const depths = cornersOf(shape, triangle).map((corner) =>
    dot([position.getX(corner), position.getY(corner), position.getZ(corner)], facing),
  );
  return Math.max(...depths);
}

function sideFacing([x, y, z]: Triple): Triple {
  const matches = SIDES.map((side) => side[0] * x + side[1] * y + side[2] * z);
  return itemAt(SIDES, matches.indexOf(Math.max(...matches)));
}

function turned([x, y, z]: Triple, angle: number): Triple {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return [x * cos + z * sin, y, z * cos - x * sin];
}
