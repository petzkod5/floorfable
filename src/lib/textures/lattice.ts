import { createChance } from "./chance.ts";
import { mix } from "./mix.ts";
import { valueAt } from "./strips.ts";
import type { Strip } from "./strips.ts";

export type Lattice = { columns: number; rows: number; seed: number };
export type Slopes = { across: Strip; down: Strip };
export type RowAdder = (strip: Strip, row: number) => void;
type Spread = { count: number; start: number };
type Positions = { cells: Int32Array; offsets: Strip; shares: Strip };
type Placement = { across: Positions; down: Positions };
type Knots = { slopes: Strip; bases: Strip };

export function drawSlopes({ columns, rows, seed }: Lattice, strength: number): Slopes {
  const chance = createChance(seed);
  const count = columns * rows;
  const across = new Float64Array(count);
  const down = new Float64Array(count);
  for (let index = 0; index < count; index++) {
    const turn = chance() * 2;
    const cosine = Math.cos(turn * Math.PI);
    const sine = Math.sqrt(1 - cosine * cosine);
    across[index] = Math.fround(cosine) * strength;
    down[index] = Math.fround(turn < 1 ? sine : -sine) * strength;
  }
  return { across, down };
}

export function spreadOver(cells: number, { count, start }: Spread): Positions {
  const positions = {
    cells: new Int32Array(count),
    offsets: new Float64Array(count),
    shares: new Float64Array(count),
  };
  for (let index = 0; index < count; index++) {
    const at = ((index + start) / count) * cells;
    const cell = Math.floor(at);
    positions.cells[index] = cell;
    positions.offsets[index] = at - cell;
    positions.shares[index] = ease(at - cell);
  }
  return positions;
}

export function createRowAdder({ columns, rows }: Lattice, slopes: Slopes, { across, down }: Placement): RowAdder {
  const knots = { slopes: new Float64Array(columns + 1), bases: new Float64Array(columns + 1) };
  const firsts = findFirsts(across.cells, columns);

  function tieKnots(row: number): void {
    const cell = down.cells[row] ?? 0;
    const upper = cell * columns;
    const lower = cell + 1 === rows ? 0 : upper + columns;
    const below = valueAt(down.offsets, row);
    const share = valueAt(down.shares, row);
    for (let column = 0; column < columns; column++) {
      const above = upper + column;
      const under = lower + column;
      knots.slopes[column] = mix(valueAt(slopes.across, above), valueAt(slopes.across, under), share);
      knots.bases[column] = mix(valueAt(slopes.down, above) * below, valueAt(slopes.down, under) * (below - 1), share);
    }
    knots.slopes[columns] = valueAt(knots.slopes, 0);
    knots.bases[columns] = valueAt(knots.bases, 0);
  }

  return (strip, row) => {
    tieKnots(row);
    addBetweenKnots(strip, knots, { ...across, firsts });
  };
}

export function ease(share: number): number {
  return share * share * share * (share * (share * 6 - 15) + 10);
}

function findFirsts(cells: Int32Array, columns: number): Int32Array {
  const firsts = new Int32Array(columns + 1).fill(cells.length);
  for (let index = cells.length - 1; index >= 0; index--) {
    firsts[cells[index] ?? 0] = index;
  }
  for (let column = columns - 1; column >= 0; column--) {
    firsts[column] = Math.min(firsts[column] ?? 0, firsts[column + 1] ?? 0);
  }
  return firsts;
}

function addBetweenKnots(
  strip: Strip,
  { slopes, bases }: Knots,
  { firsts, offsets, shares }: Positions & { firsts: Int32Array },
): void {
  for (let cell = 0; cell < firsts.length - 1; cell++) {
    const slope = valueAt(slopes, cell);
    const base = valueAt(bases, cell);
    const slopeGrowth = valueAt(slopes, cell + 1) - slope;
    const baseGrowth = valueAt(bases, cell + 1) - valueAt(slopes, cell + 1) - base;
    const end = firsts[cell + 1] ?? 0;
    for (let index = firsts[cell] ?? 0; index < end; index++) {
      const offset = valueAt(offsets, index);
      const left = slope * offset + base;
      const growth = slopeGrowth * offset + baseGrowth;
      strip[index] = valueAt(strip, index) + left + growth * valueAt(shares, index);
    }
  }
}
