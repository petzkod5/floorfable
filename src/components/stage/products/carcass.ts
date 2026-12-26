import type { BufferGeometry } from "three";

import { box } from "./part-shapes.ts";
import { onBothSides } from "./product-model.ts";

export type Carcass = { width: number; depth: number; bottom: number; top: number; columns: number };
export type Bay = { x: number; width: number };

export const BOARD = 0.022;
const BACK = 0.01;

export function carcass({ width, depth, bottom, top, columns }: Carcass): BufferGeometry[] {
  const tall = top - bottom;
  const board = Math.min(BOARD, tall / 6);
  const dividers = baysIn({ width, columns }).slice(1);
  return [
    box([width, board, depth], [0, top - board, 0]),
    box([width - BOARD * 2, board, depth - 0.004], [0, bottom, 0]),
    ...onBothSides((side) => [box([BOARD, tall - board, depth - 0.002], [(side * (width - BOARD)) / 2, bottom, 0])]),
    ...dividers.map(({ x, width: bay }) =>
      box([BOARD, tall - board * 2, depth - 0.006], [x - bay / 2, bottom + board, 0]),
    ),
  ];
}

export function backPanel({ width, depth, bottom, top }: Carcass): BufferGeometry {
  return box([width - BOARD * 2, top - bottom - 0.004, BACK], [0, bottom + 0.002, (BACK - depth) / 2 + 0.004]);
}

export function shelvesIn({ depth, bottom, top }: Carcass, bays: Bay[], rows: number): BufferGeometry[] {
  return bays.flatMap(({ x, width }) =>
    Array.from({ length: rows - 1 }, (_, index) =>
      box([width - BOARD, BOARD, depth - 0.03], [x, bottom + ((index + 1) * (top - bottom)) / rows - BOARD / 2, 0]),
    ),
  );
}

export function baysIn({ width, columns }: Pick<Carcass, "width" | "columns">): Bay[] {
  const each = (width - BOARD) / columns;
  return Array.from({ length: columns }, (_, index) => ({ x: (index - (columns - 1) / 2) * each, width: each }));
}

export function splitInto(length: number, usual: number): number {
  return Math.min(12, Math.max(1, Math.round(length / usual)));
}
