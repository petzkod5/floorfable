import type { BufferGeometry } from "three";

import { FINISH_NAMES } from "../../../lib/finishes.ts";
import { itemAt } from "../../../lib/item-at.ts";
import { dot } from "./chart.ts";
import type { Triple } from "./chart.ts";
import { foldLips } from "./fold-lips.ts";
import { cornersOf, facingOf, patchOver } from "./patches.ts";
import type { Patch } from "./patches.ts";

export type PieceInShape = {
  angle: number;
  corners: number;
  splashCorners?: number;
  splashRuns?: string[];
  blocksLight?: boolean;
  countertopRow?: number | undefined;
  countertopAt?: number;
  hasBasins?: boolean;
  hasTub?: boolean;
  hasLips?: boolean;
};
type FurniturePatch = { patch: Patch; row: number | string | undefined };

const BETWEEN_POINTS = 0.6;
const BETWEEN_LAYERS = 0.1;
const ON_THE_COUNTERTOP = 0.05;
const ON_THE_FLOOR = 0.01;
const SLOPE_IN_TUB = 0.05;
const CERAMIC = FINISH_NAMES.indexOf("ceramic");
const UP: Triple = [0, 1, 0];
const AHEAD: Triple = [0, 0, 1];
const TO_THE_RIGHT: Triple = [1, 0, 0];
const SPLASH_SIDES = [AHEAD, TO_THE_RIGHT];
const SIDES: Triple[] = [TO_THE_RIGHT, [-1, 0, 0], UP, [0, -1, 0], AHEAD, [0, 0, -1]];

export function furniturePatches(shape: BufferGeometry, pieces: PieceInShape[]): Patch[] {
  let start = 0;
  const patches = pieces.flatMap((piece): FurniturePatch[] => {
    const { angle, corners, splashCorners = 0, blocksLight = true, countertopRow } = piece;
    const ceiling = countertopRow === undefined ? Infinity : (piece.countertopAt ?? 0) + ON_THE_COUNTERTOP;
    const first = start;
    start += corners / 3;
    const triangles = Array.from({ length: (corners - splashCorners) / 3 }, (_, index) => first + index).filter(
      (triangle) => !liesOnFloor(shape, triangle),
    );
    const bySide = Map.groupBy(triangles, (triangle) =>
      isInBowl(shape, piece, triangle) ? UP : sideFacing(turned(facingOf(shape, triangle), -angle)),
    );
    const inLayers = [...bySide].map(([side, group]) => {
      const facing = turned(side, angle);
      const isAbove = (triangle: number): boolean => side === UP && depthOf(shape, facing, triangle) > ceiling;
      const above = group.filter((triangle) => isAbove(triangle));
      const below = group.filter((triangle) => !isAbove(triangle));
      return { side, facing, layers: [...byDepth(shape, facing, above), ...byDepth(shape, facing, below)] };
    });
    const sides = piece.hasLips === true ? foldLips(shape, inLayers) : inLayers;
    const body = sides.flatMap(({ side, facing, layers }) =>
      layers.map((layer, index, { length }) => ({
        patch: { ...patchOver(facing, layer), spacing: BETWEEN_POINTS, isSolid: false, blocksLight },
        row: side === UP && index === length - 1 ? countertopRow : undefined,
      })),
    );
    return [...body, ...splashPatches(shape, piece, { from: start - splashCorners / 3, to: start })];
  });
  return joinRows(patches);
}

function splashPatches(
  shape: BufferGeometry,
  { angle, splashRuns = [] }: PieceInShape,
  { from, to }: { from: number; to: number },
): FurniturePatch[] {
  const triangles = Array.from({ length: to - from }, (_, index) => from + index);
  const bySide = Map.groupBy(triangles, (triangle) => sideFacing(turned(facingOf(shape, triangle), -angle)));
  return [...bySide].map(([side, group]) => ({
    patch: { ...patchOver(turned(side, angle), group), isSolid: false },
    row: splashRuns[SPLASH_SIDES.indexOf(side)],
  }));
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

function isInBowl(shape: BufferGeometry, { hasBasins, hasTub }: PieceInShape, triangle: number): boolean {
  const isPossible = hasBasins === true || (hasTub === true && facingOf(shape, triangle)[1] > SLOPE_IN_TUB);
  return isPossible && isCeramic(shape, triangle);
}

function isCeramic(shape: BufferGeometry, triangle: number): boolean {
  return shape.getAttribute("finish").getX(itemAt(cornersOf(shape, triangle), 0)) === CERAMIC;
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
