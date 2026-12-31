import { Box3, Vector3 } from "three";
import type { BufferGeometry } from "three";

import { distancesTo, neighboursBefore } from "./distances.ts";
import { fillSolid } from "./fill-solid.ts";
import { Grid } from "./grid.ts";

export type Shade = { at: Vector3; size: Vector3 };
type Core = { cells: number[]; middle: Vector3; box: Box3 };
type Solid = { grid: Grid; depths: Float32Array; bottom: number; height: number };
type Cores = { cores: Core[]; inset: number };
type Found = { shades: Shade[]; isInShade: (place: Vector3) => boolean };

const THICK_ENOUGH = 0.55;
const STANDS_ON_FLOOR = 0.08;
const HIGHEST_FOOT = 0.75;
const UPPER_PART = 0.7;
const TO_THE_RIMS = 2.4;
const PAST_THE_SIDES = 1.4;
const LEEWAY = 1;

export function findShades(shape: BufferGeometry): Found {
  shape.computeBoundingBox();
  const whole = shape.boundingBox ?? new Box3();
  const grid = new Grid(whole);
  const filled = fillSolid(shape, grid);
  const depths = distancesTo((cell) => filled[cell] === 0, grid);
  const { cores, inset } = coresOfShades({
    grid,
    depths,
    bottom: whole.min.y,
    height: whole.max.y - whole.min.y,
  });
  const inCore = new Set(cores.flatMap(({ cells }) => cells));
  const fromCore = distancesTo((cell) => inCore.has(cell), grid);
  const farthest = inset * TO_THE_RIMS + LEEWAY;
  const around = cores.map(({ box }) => box.clone().expandByScalar((inset * PAST_THE_SIDES + LEEWAY) * grid.cell));
  return {
    shades: cores.map(({ middle, box }) => ({
      at: middle,
      size: box
        .clone()
        .expandByScalar(inset * grid.cell)
        .getSize(new Vector3()),
    })),
    isInShade: (place) =>
      (fromCore[grid.indexAt(place)] ?? Infinity) <= farthest && around.some((box) => box.containsPoint(place)),
  };
}

function coresOfShades(solid: Solid): Cores {
  const { grid, bottom, height } = solid;
  let above = bottom;
  let found = thickParts(solid, above);
  while (found.cores.length > 0) {
    const inset = found.inset * grid.cell;
    const hanging = found.cores.filter(({ box }) => box.min.y - inset > bottom + height * STANDS_ON_FLOOR);
    if (hanging.length > 0) {
      return { ...found, cores: hanging };
    }
    const top = Math.max(...found.cores.map(({ box }) => box.max.y)) + inset;
    if (top > bottom + height * HIGHEST_FOOT) {
      return found;
    }
    above = Math.max(top, above + grid.cell);
    found = thickParts(solid, above);
  }
  return upperPart(solid);
}

function thickParts({ grid, depths }: Solid, above: number): Cores {
  const cells = [...depths.keys()].filter((cell) => (depths[cell] ?? 0) > 0 && grid.middleOf(cell).y > above);
  let deepest = 0;
  for (const cell of cells) {
    deepest = Math.max(deepest, depths[cell] ?? 0);
  }
  const inset = deepest * THICK_ENOUGH;
  return { cores: joined(new Set(cells.filter((cell) => (depths[cell] ?? 0) > inset)), grid), inset };
}

function upperPart({ grid, depths, bottom, height }: Solid): Cores {
  const cells = [...depths.keys()].filter(
    (cell) => (depths[cell] ?? 0) > 0 && grid.middleOf(cell).y > bottom + height * UPPER_PART,
  );
  return { cores: cells.length > 0 ? [coreOf(cells, grid)] : [], inset: 0 };
}

function joined(left: Set<number>, grid: Grid): Core[] {
  const steps = neighboursBefore(grid).flatMap(({ step }) => [step, -step]);
  const cores: Core[] = [];
  for (const first of left) {
    const cells = [first];
    left.delete(first);
    for (const cell of cells) {
      cells.push(...steps.map((step) => cell + step).filter((beside) => left.delete(beside)));
    }
    cores.push(coreOf(cells, grid));
  }
  return cores;
}

function coreOf(cells: number[], grid: Grid): Core {
  const places = cells.map((cell) => grid.middleOf(cell));
  const middle = new Vector3();
  for (const place of places) {
    middle.addScaledVector(place, 1 / places.length);
  }
  return { cells, middle, box: new Box3().setFromPoints(places) };
}
