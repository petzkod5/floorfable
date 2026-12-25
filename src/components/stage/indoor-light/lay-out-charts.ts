import { itemAt } from "../../../lib/item-at.ts";
import { clamp } from "../../../lib/plan/geometry.ts";
import { ATLAS_SIZE, cross, dot, ROWS_FOR_CHARTS, unit } from "./chart.ts";
import type { Chart, Surface, Triple } from "./chart.ts";

export type Outline = { surface: Surface; corners: Triple[] };
type Sheet = Omit<Chart, "left" | "top">;
type Span = { from: number; count: number; step: number };

const COARSER = 1.2;
const TOO_NARROW = 0.08;
const NEARLY_LEVEL = 0.9;

export function layOutCharts(outlines: Outline[], coarser = 1): Chart[] {
  const sheets = outlines.map((outline) => sheetOver(outline, coarser));
  return packed(sheets) ?? layOutCharts(outlines, coarser * COARSER);
}

function sheetOver({ surface, corners }: Outline, coarser: number): Sheet {
  const { facing, reach } = surface;
  const spacing = surface.spacing * coarser;
  const across =
    Math.abs(facing[1]) > NEARLY_LEVEL ? unit([facing[1], -facing[0], 0]) : unit([facing[2], 0, -facing[0]]);
  const up = cross(facing, across);
  const height = Math.max(...corners.map((corner) => dot(corner, facing)));
  const wide = spanOf(corners, across, reach, spacing);
  const high = spanOf(corners, up, reach, spacing);
  const place = (axis: 0 | 1 | 2): number => across[axis] * wide.from + up[axis] * high.from + facing[axis] * height;
  return {
    start: [place(0), place(1), place(2)],
    across,
    up,
    facing,
    columns: wide.count,
    rows: high.count,
    stepAcross: wide.step,
    stepUp: high.step,
  };
}

function spanOf(corners: Triple[], axis: Triple, reach: number, spacing: number): Span {
  const places = corners.map((corner) => clamp(dot(corner, axis), -reach, reach));
  const from = Math.min(...places);
  const length = Math.max(...places) - from;
  if (length < TOO_NARROW) {
    return { from: from + length / 2, count: 1, step: 1 };
  }
  const gaps = Math.min(Math.ceil(length / spacing), ATLAS_SIZE / 4);
  return { from, count: gaps + 1, step: length / gaps };
}

function packed(sheets: Sheet[]): Chart[] | null {
  const charts: Chart[] = [];
  const tallestFirst = sheets
    .map((_, index) => index)
    .toSorted((one, other) => itemAt(sheets, other).rows - itemAt(sheets, one).rows);
  let shelf = { left: 1, top: 0, height: 1 };
  for (const index of tallestFirst) {
    const sheet = itemAt(sheets, index);
    if (shelf.left + sheet.columns > ATLAS_SIZE || sheet.rows > shelf.height) {
      shelf =
        shelf.left > 1 || shelf.top > 0
          ? { left: 0, top: shelf.top + shelf.height, height: sheet.rows }
          : { ...shelf, height: sheet.rows };
    }
    if (shelf.top + shelf.height > ROWS_FOR_CHARTS) {
      return null;
    }
    charts[index] = { ...sheet, left: shelf.left, top: shelf.top };
    shelf.left += sheet.columns;
  }
  return charts;
}
