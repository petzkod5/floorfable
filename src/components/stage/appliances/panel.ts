import { BufferAttribute, BufferGeometry, PlaneGeometry } from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

import { finishPart } from "../products/part-shapes.ts";
import type { Triple } from "../products/part-shapes.ts";

export type Rect = { left: number; right: number; from: number; to: number };
export type Panel = { face: number; thickness: number; round?: number; crown?: number; opening?: Rect };

type Line = { core: number; angle: number; isBack: boolean };
type Span = { from: number; to: number };
type Grid = { columns: Line[]; rows: Line[] };

const ROUND = 0.004;
const QUARTER = Math.PI / 2;
const CROWN_STEPS = 8;

export function panel(rect: Rect, { face, thickness, round = ROUND, crown = 0, opening }: Panel): BufferGeometry {
  const { left, right, from, to } = rect;
  const crownStops = crown > 0 ? evenly({ from: left, to: right }, CROWN_STEPS) : [];
  const grid = {
    columns: linesAcross({ from: left, to: right }, round, [
      ...crownStops,
      ...(opening ? [opening.left, opening.right] : []),
    ]),
    rows: linesAcross({ from, to }, round, opening ? [opening.from, opening.to] : []),
  };
  const [middle, half] = [(left + right) / 2, (right - left) / 2];
  const pointAt = (column: Line, row: Line): Triple => {
    const x = column.core + round * Math.sin(column.angle) * Math.cos(row.angle);
    const y = row.core + round * Math.sin(row.angle);
    const front = face - round + round * Math.cos(column.angle) * Math.cos(row.angle);
    const isBack = column.isBack || row.isBack;
    return [x, y, isBack ? face - thickness : front - setback((x - middle) / half, crown)];
  };
  const back = finishPart(new PlaneGeometry(right - left, to - from), [middle, (from + to) / 2, face - thickness], {
    turn: Math.PI,
  });
  return mergeGeometries([skinOver(grid, pointAt, opening), back]);
}

export function setback(share: number, crown: number): number {
  return crown * share ** 2;
}

export function grow({ left, right, from, to }: Rect, by: number): Rect {
  return { left: left - by, right: right + by, from: from - by, to: to + by };
}

export function sheet({ left, right, from, to }: Rect, z: number): BufferGeometry {
  return finishPart(new PlaneGeometry(right - left, to - from), [(left + right) / 2, (from + to) / 2, z]);
}

export function sheetAround(outer: Rect, opening: Rect, z: number): BufferGeometry[] {
  const { from, to } = opening;
  return [
    sheet({ ...outer, to: from }, z),
    sheet({ ...outer, from: to }, z),
    sheet({ left: outer.left, right: opening.left, from, to }, z),
    sheet({ left: opening.right, right: outer.right, from, to }, z),
  ];
}

function evenly({ from, to }: Span, steps: number): number[] {
  return Array.from({ length: steps + 1 }, (_, step) => from + ((to - from) * step) / steps);
}

function linesAcross({ from, to }: Span, round: number, stops: number[]): Line[] {
  const [first, last] = [from + round, to - round];
  const between = [...new Set(stops)]
    .filter((stop) => stop > first && stop < last)
    .toSorted((one, other) => one - other);
  return [
    line(first, -QUARTER, true),
    ...[-QUARTER, -QUARTER / 2, 0].map((angle) => line(first, angle)),
    ...between.map((core) => line(core, 0)),
    ...[0, QUARTER / 2, QUARTER].map((angle) => line(last, angle)),
    line(last, QUARTER, true),
  ];
}

function line(core: number, angle: number, isBack = false): Line {
  return { core, angle, isBack };
}

function skinOver(
  { columns, rows }: Grid,
  pointAt: (column: Line, row: Line) => Triple,
  opening: Rect | undefined,
): BufferGeometry {
  const points = rows.flatMap((row) => columns.flatMap((column) => pointAt(column, row)));
  const cells = rows.slice(1).flatMap((row, below) =>
    columns.slice(1).flatMap((column, before) => {
      const middle = { x: middleOf(columns[before], column), y: middleOf(rows[below], row) };
      return isInside(middle, opening) ? [] : cellAt(below * columns.length + before, columns.length);
    }),
  );
  const skin = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
  const joined = mergeVertices(skin.setIndex(cells));
  joined.setIndex(withoutSlivers([...(joined.index?.array ?? [])]));
  joined.computeVertexNormals();
  return finishPart(joined);
}

function middleOf(one: Line | undefined, other: Line): number {
  return ((one ?? other).core + other.core) / 2;
}

function isInside({ x, y }: { x: number; y: number }, opening: Rect | undefined): boolean {
  return opening !== undefined && x > opening.left && x < opening.right && y > opening.from && y < opening.to;
}

function cellAt(corner: number, across: number): number[] {
  const above = corner + across;
  return [corner, corner + 1, above + 1, corner, above + 1, above];
}

function withoutSlivers(corners: number[]): number[] {
  return Array.from({ length: corners.length / 3 }, (_, index) => corners.slice(index * 3, index * 3 + 3))
    .filter((triangle) => new Set(triangle).size === 3)
    .flat();
}
