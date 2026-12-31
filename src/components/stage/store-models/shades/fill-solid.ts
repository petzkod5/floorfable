import { Triangle, Vector3 } from "three";
import type { BufferGeometry } from "three";

import { allTriangles, cornersOf } from "../../indoor-light/patches.ts";
import { fillOpenShades } from "./fill-open-shades.ts";
import type { Grid } from "./grid.ts";

type Line = { step: number; count: number };
type Slice = { first: number; across: Line; along: Line };

const EMPTY = 0;
const OUTSIDE = 1;
const TURNS = [
  [0, 1, 2],
  [1, 0, 2],
  [2, 0, 1],
] as const;

export function fillSolid(shape: BufferGeometry, grid: Grid): Uint8Array {
  const surface = cellsOnSurface(shape, grid);
  const solid = Uint8Array.from(surface);
  for (const [facing, across, along] of TURNS) {
    for (let layer = 0; layer < grid.counts[facing]; layer++) {
      const slice = {
        first: layer * grid.steps[facing],
        across: { step: grid.steps[across], count: grid.counts[across] },
        along: { step: grid.steps[along], count: grid.counts[along] },
      };
      fillSlice(surface, solid, slice);
    }
  }
  fillOpenShades(surface, solid, grid);
  return solid;
}

function cellsOnSurface(shape: BufferGeometry, grid: Grid): Uint8Array {
  const position = shape.getAttribute("position");
  const cells = new Uint8Array(grid.length);
  const triangle = new Triangle();
  for (const index of allTriangles(shape)) {
    const [first = 0, second = 0, third = 0] = cornersOf(shape, index);
    triangle.setFromAttributeAndIndices(position, first, second, third);
    markTriangle(triangle, grid, cells);
  }
  return cells;
}

function markTriangle({ a: first, b: second, c: third }: Triangle, grid: Grid, cells: Uint8Array): void {
  const longest = Math.max(first.distanceTo(second), second.distanceTo(third), third.distanceTo(first));
  const steps = Math.max(1, Math.ceil((longest / grid.cell) * 2));
  const toSecond = second.clone().sub(first).divideScalar(steps);
  const toThird = third.clone().sub(first).divideScalar(steps);
  const place = new Vector3();
  for (let one = 0; one <= steps; one++) {
    for (let other = 0; other <= steps - one; other++) {
      place.copy(first).addScaledVector(toSecond, one).addScaledVector(toThird, other);
      cells[grid.indexAt(place)] = 1;
    }
  }
}

function fillSlice(surface: Uint8Array, solid: Uint8Array, slice: Slice): void {
  const { across } = slice;
  const reached = reachFromEdge(surface, slice);
  for (let place = 0; place < reached.length; place++) {
    if (reached[place] === EMPTY) {
      solid[cellIn(slice, place % across.count, Math.floor(place / across.count))] = 1;
    }
  }
}

function reachFromEdge(surface: Uint8Array, slice: Slice): Uint8Array {
  const { across, along } = slice;
  const reached = new Uint8Array(across.count * along.count);
  const next = [0];
  reached[0] = OUTSIDE;
  for (let place = next.pop(); place !== undefined; place = next.pop()) {
    const column = place % across.count;
    const row = Math.floor(place / across.count);
    for (const [beside, below] of [
      [column - 1, row],
      [column + 1, row],
      [column, row - 1],
      [column, row + 1],
    ] as const) {
      const isIn = beside >= 0 && beside < across.count && below >= 0 && below < along.count;
      const spot = below * across.count + beside;
      if (isIn && reached[spot] === EMPTY && surface[cellIn(slice, beside, below)] === EMPTY) {
        reached[spot] = OUTSIDE;
        next.push(spot);
      }
    }
  }
  return reached;
}

function cellIn({ first, across, along }: Slice, column: number, row: number): number {
  return first + column * across.step + row * along.step;
}
