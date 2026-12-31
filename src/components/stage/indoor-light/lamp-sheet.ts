import { DataUtils } from "three";

import { itemAt } from "../../../lib/item-at.ts";
import { along, ATLAS_SIZE } from "./chart.ts";
import type { Chart, Triple } from "./chart.ts";
import type { EarlierLamps } from "./earlier-lamps.ts";
import { offTheEdge } from "./find-points.ts";
import type { HomeTracer } from "./home-tracer.ts";
import type { LampReach } from "./lamp-reach.ts";
import { lampsOnPoint, lampsReaching } from "./lamps-on-points.ts";
import { spotsOf } from "./smooth.ts";

export const DOTS_PER_SPOT = 4;
export const LAMP_SHEET_SIZE = ATLAS_SIZE * DOTS_PER_SPOT;

const OFF_THE_SURFACE = 0.01;
const CORNERS = [0, DOTS_PER_SPOT - 1, DOTS_PER_SPOT * (DOTS_PER_SPOT - 1), DOTS_PER_SPOT ** 2 - 1];

export type LampSheet = Uint16Array<ArrayBuffer>;
type Dot = { index: number; at: Triple; chart: Chart };
type Share = { part: number; parts: number };
type Sight = { lamps: LampReach[]; tracer: HomeTracer; earlier: EarlierLamps | null };

export function traceLampSheet(charts: (Chart | null)[], sight: Sight, { part, parts }: Share): LampSheet {
  const { lamps, earlier } = sight;
  const sheet = new Uint16Array(lamps.length > 0 ? LAMP_SHEET_SIZE ** 2 : 0);
  for (const [surface, chart] of lamps.length > 0 ? charts.entries() : []) {
    for (const spot of chart ? spotsOf(chart) : []) {
      if (chart && spot % parts === part && earlier?.copyDots({ spot, chart, surface }, sheet) !== true) {
        traceSpot(sheet, dotsAround(chart, spot), sight);
      }
    }
  }
  return sheet;
}

function traceSpot(sheet: LampSheet, dots: Dot[], { lamps, tracer }: Sight): void {
  const corners = CORNERS.map((corner) => itemAt(dots, corner));
  const reaching = lampsReaching(corners, lamps, tracer);
  if (reaching.length > 0) {
    for (const dot of dots) {
      sheet[dot.index] = DataUtils.toHalfFloat(lampsOnPoint(dot, reaching, tracer));
    }
  }
}

export function dotsAround(chart: Chart, spot: number): Dot[] {
  const firstColumn = ((spot % ATLAS_SIZE) - chart.left) * DOTS_PER_SPOT;
  const firstRow = (Math.floor(spot / ATLAS_SIZE) - chart.top) * DOTS_PER_SPOT;
  return Array.from({ length: DOTS_PER_SPOT ** 2 }, (_, dot) => {
    const column = firstColumn + (dot % DOTS_PER_SPOT);
    const row = firstRow + Math.floor(dot / DOTS_PER_SPOT);
    return { index: dotIn(chart, column, row), at: placeOf(chart, column, row), chart };
  });
}

export function addLampSheet(sheet: LampSheet, part: LampSheet): void {
  for (const [dot, light] of part.entries()) {
    if (light > 0) {
      sheet[dot] = light;
    }
  }
}

export function firstDotOf(spot: number): number {
  return dotIn({ left: spot % ATLAS_SIZE, top: Math.floor(spot / ATLAS_SIZE) }, 0, 0);
}

export function dotIn({ left, top }: Pick<Chart, "left" | "top">, column: number, row: number): number {
  return (top * DOTS_PER_SPOT + row) * LAMP_SHEET_SIZE + left * DOTS_PER_SPOT + column;
}

function placeOf(chart: Chart, column: number, row: number): Triple {
  const { start, across, up, facing, columns, rows, stepAcross, stepUp } = chart;
  const beside = along(start, across, offTheEdge(spotsAlong(column), columns, stepAcross));
  return along(along(beside, up, offTheEdge(spotsAlong(row), rows, stepUp)), facing, OFF_THE_SURFACE);
}

function spotsAlong(dot: number): number {
  return (dot + 0.5) / DOTS_PER_SPOT - 0.5;
}
