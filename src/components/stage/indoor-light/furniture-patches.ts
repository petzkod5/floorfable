import type { BufferGeometry } from "three";

import { itemAt } from "../../../lib/item-at.ts";
import { dot } from "./chart.ts";
import type { Triple } from "./chart.ts";
import { cornersOf, facingOf, patchOver } from "./patches.ts";
import type { Patch } from "./patches.ts";

export type PieceInShape = { angle: number; corners: number; blocksLight?: boolean; countertopRow?: number | undefined };
type FurniturePatch = { patch: Patch; row: number | undefined };

const BETWEEN_POINTS = 0.6;
const BETWEEN_LAYERS = 0.1;
const ON_THE_FLOOR = 0.01;
const UP: Triple = [0, 1, 0];
const SIDES: Triple[] = [
  [1, 0, 0],
  [-1, 0, 0],
  UP,
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

export function furniturePatches(shape: BufferGeometry, pieces: PieceInShape[]): Patch[] {
  let start = 0;
  const patches = pieces.flatMap(({ angle, corners, blocksLight = true, countertopRow }): FurniturePatch[] => {
    const first = start;
    start += corners / 3;
    const triangles = Array.from({ length: corners / 3 }, (_, index) => first + index).filter(
      (triangle) => !liesOnFloor(shape, triangle),
    );
    const bySide = Map.groupBy(triangles, (triangle) => sideFacing(turned(facingOf(shape, triangle), -angle)));
    return [...bySide].flatMap(([side, group]) => {
      const facing = turned(side, angle);
      return byDepth(shape, facing, group).map((layer, index, { length }) => ({
        patch: { ...patchOver(facing, layer), spacing: BETWEEN_POINTS, isSolid: false, blocksLight },
        row: side === UP && index === length - 1 ? countertopRow : undefined,
      }));
    });
  });
  return joinRows(patches);
}

function joinRows(patches: FurniturePatch[]): Patch[] {
  const byRow = Map.groupBy(patches, ({ patch, row }) => row ?? patch);
  return [...byRow.values()].map((group) => ({
    ...itemAt(group, 0).patch,
    triangles: group.flatMap(({ patch }) => patch.triangles),
  }));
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
