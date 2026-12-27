import { itemAt } from "../item-at.ts";
import { clamp } from "./geometry.ts";

export type Row = { left: number; columns: number; cell: number };
export type Run = { from: number; to: number };

export function runWithin(row: Row, left: number, right: number): Run {
  return {
    from: countCells(row, left, (middle) => middle < left),
    to: countCells(row, right, (middle) => middle <= right),
  };
}

export function runsBetweenCrossings(row: Row, crossings: number[]): Run[] {
  const ends = crossings
    .map((crossing) => countCells(row, crossing, (middle) => middle < crossing))
    .toSorted((first, second) => first - second);
  return ends.flatMap((to, index) => (index % 2 === 1 ? [{ from: itemAt(ends, index - 1), to }] : []));
}

function countCells({ left, columns, cell }: Row, near: number, isCounted: (middle: number) => boolean): number {
  let count = clamp(Math.round((near - left) / cell), 0, columns);
  while (count > 0 && !isCounted(left + (count - 0.5) * cell)) {
    count -= 1;
  }
  while (count < columns && isCounted(left + (count + 0.5) * cell)) {
    count += 1;
  }
  return count;
}
