import { itemAt } from "../item-at.ts";
import type { Bounds } from "../plan/geometry.ts";
import type { Row, Run } from "../plan/runs.ts";

export type Mask = { left: number; top: number; columns: number; rows: number; cells: Uint8Array };
export type Block = { column: number; row: number; columns: number; rows: number };
type Bar = { column: number; height: number };

export const CELL = 0.1;
const MARGIN = 5;

export function maskWithin({ left, right, top, bottom }: Bounds, runsAt: (z: number, row: Row) => Run[]): Mask {
  const columns = Math.ceil((right - left) / CELL) + MARGIN * 2;
  const rows = Math.ceil((bottom - top) / CELL) + MARGIN * 2;
  const mask = {
    left: left - MARGIN * CELL,
    top: top - MARGIN * CELL,
    columns,
    rows,
    cells: new Uint8Array(columns * rows),
  };
  for (let row = 0; row < rows; row++) {
    for (const { from, to } of runsAt(mask.top + (row + 0.5) * CELL, { left: mask.left, columns, cell: CELL })) {
      mask.cells.fill(1, row * columns + from, row * columns + to);
    }
  }
  return mask;
}

export function maskWithout(mask: Mask, hidden: Mask): Mask {
  return { ...mask, cells: mask.cells.map((cell, index) => (hidden.cells[index] === 1 ? 0 : cell)) };
}

export function shareMarked({ columns, rows, cells }: Mask, block: Block): number {
  let marked = 0;
  for (let { row } = block; row < block.row + block.rows; row++) {
    for (let { column } = block; column < block.column + block.columns; column++) {
      const isOnMask = row >= 0 && column >= 0 && row < rows && column < columns;
      marked += isOnMask ? (cells[row * columns + column] ?? 0) : 0;
    }
  }
  return marked / Math.max(1, block.rows * block.columns);
}

export function clearBlock({ columns, cells }: Mask, block: Block): void {
  for (let { row } = block; row < block.row + block.rows; row++) {
    cells.fill(0, row * columns + block.column, row * columns + block.column + block.columns);
  }
}

export function largestBlock({ columns, rows, cells }: Mask): Block {
  const heights = new Uint16Array(columns);
  let best: Block = { column: 0, row: 0, columns: 0, rows: 0 };
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      heights[column] = cells[row * columns + column] === 1 ? (heights[column] ?? 0) + 1 : 0;
    }
    const here = largestUnder(heights);
    if (here.columns * here.rows > best.columns * best.rows) {
      best = { ...here, row: row - here.rows + 1 };
    }
  }
  return best;
}

export function boundsOfBlock({ left, top }: Mask, { column, row, columns, rows }: Block): Bounds {
  return {
    left: left + column * CELL,
    right: left + (column + columns) * CELL,
    top: top + row * CELL,
    bottom: top + (row + rows) * CELL,
  };
}

function largestUnder(heights: Uint16Array): Block {
  const rising: Bar[] = [];
  let best: Block = { column: 0, row: 0, columns: 0, rows: 0 };
  for (let column = 0; column <= heights.length; column++) {
    const height = heights[column] ?? 0;
    let start = column;
    while (rising.length > 0 && itemAt(rising, -1).height >= height) {
      const bar = itemAt(rising, -1);
      rising.pop();
      start = bar.column;
      if (bar.height * (column - start) > best.rows * best.columns) {
        best = { column: start, row: 0, columns: column - start, rows: bar.height };
      }
    }
    rising.push({ column: start, height });
  }
  return best;
}
