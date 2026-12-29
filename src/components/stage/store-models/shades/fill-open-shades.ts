import { neighboursBefore } from "./distances.ts";
import type { Grid } from "./grid.ts";

const SIDES_CLOSED = 15;

export function fillOpenShades(surface: Uint8Array, solid: Uint8Array, grid: Grid): void {
  const closed = new Uint8Array(grid.length);
  const backwards = grid.inner.toReversed();
  for (const { step } of neighboursBefore(grid)) {
    countClosed(surface, closed, { step, cells: grid.inner });
    countClosed(surface, closed, { step: -step, cells: backwards });
  }
  for (const cell of grid.inner) {
    if ((closed[cell] ?? 0) >= SIDES_CLOSED) {
      solid[cell] = 1;
    }
  }
}

function countClosed(
  surface: Uint8Array,
  closed: Uint8Array,
  { step, cells }: { step: number; cells: number[] },
): void {
  const isClosed = new Uint8Array(surface.length);
  for (const cell of cells) {
    if (surface[cell + step] === 1 || isClosed[cell + step] === 1) {
      isClosed[cell] = 1;
      closed[cell] = (closed[cell] ?? 0) + 1;
    }
  }
}
