import { boundsOf, crossingsAt } from "./geometry.ts";
import type { Spot } from "./geometry.ts";
import type { Plan, Room, Wall } from "./model.ts";
import { runsBetweenCrossings } from "./runs.ts";
import type { Run } from "./runs.ts";
import { distanceToWall } from "./walls.ts";

export type Slab = { x: number; z: number; width: number; depth: number };

type Grid = { left: number; top: number; columns: number; rows: number };
type Cell = { column: number; row: number };

const CELL = 0.1;
const PADDING_CELLS = 5;

const known = new WeakMap<Plan, Slab[]>();

export function findRoof(plan: Plan): Slab[] {
  const roof = known.get(plan) ?? workOutRoof(plan);
  known.set(plan, roof);
  return roof;
}

function workOutRoof(plan: Plan): Slab[] {
  const grid = makeGrid(plan);
  const covered = findEnclosed(grid, markWalls(grid, plan.walls));
  for (const room of plan.rooms.filter(({ kind }) => kind !== "outdoor")) {
    fillRoom(grid, covered, room, 1);
  }
  for (const room of plan.rooms.filter(({ kind }) => kind === "outdoor")) {
    fillRoom(grid, covered, room, 0);
  }
  return mergeIntoSlabs(grid, covered);
}

export function isUnderRoof({ x, z }: Spot, roof: Slab[]): boolean {
  return roof.some((slab) => x >= slab.x && x <= slab.x + slab.width && z >= slab.z && z <= slab.z + slab.depth);
}

function makeGrid(plan: Plan): Grid {
  const bounds = boundsOf(plan.walls.flatMap(({ start, end }) => [start, end]));
  const left = bounds.left - CELL * PADDING_CELLS;
  const top = bounds.top - CELL * PADDING_CELLS;
  return {
    left,
    top,
    columns: Math.ceil((bounds.right - left) / CELL) + PADDING_CELLS,
    rows: Math.ceil((bounds.bottom - top) / CELL) + PADDING_CELLS,
  };
}

function centerOf(grid: Grid, { column, row }: Cell): Spot {
  return { x: grid.left + (column + 0.5) * CELL, z: grid.top + (row + 0.5) * CELL };
}

function fillRoom(grid: Grid, cells: Uint8Array, { corners }: Room, value: 0 | 1): void {
  const bounds = boundsOf(corners);
  const lastRow = Math.min(grid.rows - 1, Math.ceil((bounds.bottom - grid.top) / CELL));
  const { left, columns } = grid;
  for (let row = Math.max(0, Math.floor((bounds.top - grid.top) / CELL) - 1); row <= lastRow; row++) {
    const crossings = crossingsAt(grid.top + (row + 0.5) * CELL, corners);
    for (const { from, to } of runsBetweenCrossings({ left, columns, cell: CELL }, crossings)) {
      cells.fill(value, row * columns + from, row * columns + to);
    }
  }
}

function isOnGrid({ columns, rows }: Grid, { column, row }: Cell): boolean {
  return row >= 0 && column >= 0 && row < rows && column < columns;
}

function markWalls(grid: Grid, walls: Wall[]): Uint8Array {
  const solid = new Uint8Array(grid.columns * grid.rows);
  for (const wall of walls) {
    const reach = Math.max(wall.thickness / 2, CELL * 0.75);
    for (const cell of cellsAround(grid, wall, reach)) {
      if (distanceToWall(centerOf(grid, cell), wall) <= reach) {
        solid[cell.row * grid.columns + cell.column] = 1;
      }
    }
  }
  return solid;
}

function cellsAround(grid: Grid, wall: Wall, reach: number): Cell[] {
  const bounds = boundsOf([wall.start, wall.end]);
  const firstColumn = Math.floor((bounds.left - reach - grid.left) / CELL);
  const lastColumn = Math.floor((bounds.right + reach - grid.left) / CELL);
  const firstRow = Math.floor((bounds.top - reach - grid.top) / CELL);
  const lastRow = Math.floor((bounds.bottom + reach - grid.top) / CELL);
  const cells: Cell[] = [];
  for (let row = firstRow; row <= lastRow; row++) {
    for (let column = firstColumn; column <= lastColumn; column++) {
      cells.push({ column, row });
    }
  }
  return cells.filter((cell) => isOnGrid(grid, cell));
}

function findEnclosed({ columns }: Grid, solid: Uint8Array): Uint8Array {
  const enclosed = new Uint8Array(solid.length).fill(1);
  const isReached = new Uint8Array(solid.length);
  const outside = [0];
  isReached[0] = 1;
  for (const cell of outside) {
    enclosed[cell] = 0;
    for (const next of [cell - columns, cell - 1, cell + 1, cell + columns]) {
      enclosed[next] = 0;
      if (isReached[next] === 0 && solid[next] === 0) {
        isReached[next] = 1;
        outside.push(next);
      }
    }
  }
  return enclosed;
}

function mergeIntoSlabs(grid: Grid, covered: Uint8Array): Slab[] {
  const slabs: Slab[] = [];
  let slabsAbove = new Map<string, Slab>();
  for (let row = 0; row < grid.rows; row++) {
    const slabsHere = new Map<string, Slab>();
    for (const { from, to } of coveredRuns(covered.subarray(row * grid.columns, (row + 1) * grid.columns))) {
      const key = `${from}-${to}`;
      const above = slabsAbove.get(key);
      const slab = above ?? {
        x: grid.left + from * CELL,
        z: grid.top + row * CELL,
        width: (to - from) * CELL,
        depth: 0,
      };
      if (!above) {
        slabs.push(slab);
      }
      slab.depth += CELL;
      slabsHere.set(key, slab);
    }
    slabsAbove = slabsHere;
  }
  return slabs;
}

function coveredRuns(cells: Uint8Array): Run[] {
  const runs: Run[] = [];
  let from = cells.indexOf(1);
  while (from !== -1) {
    const end = cells.indexOf(0, from);
    const to = end === -1 ? cells.length : end;
    runs.push({ from, to });
    from = cells.indexOf(1, to);
  }
  return runs;
}
