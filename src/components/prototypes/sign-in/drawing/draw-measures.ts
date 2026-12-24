import type { House, Point } from "./house.ts";
import { inkOf, inTurn, progressAt, setPencil, strokeLine, writeText } from "./pencil.ts";
import type { Sheet } from "./pencil.ts";

type Measure = { from: Point; to: Point; length: number };

const AXES_START = [0, 0.9] as const;
const MEASURES_START = [13.6, 15.6] as const;
const NEAR = 2.6;
const FAR = 4.4;
const BUBBLE_AT = -3.9;
const BUBBLE = 0.85;
const TICK = "#96999d";

export function drawAxes(sheet: Sheet, { axes, size }: House): void {
  for (const [index, x] of axes.across.entries()) {
    drawAxis(sheet, { from: [x, BUBBLE_AT], to: [x, size[1] + 1.4], label: `${index + 1}` }, index);
  }
  for (const [index, y] of axes.down.entries()) {
    drawAxis(
      sheet,
      { from: [BUBBLE_AT, y], to: [size[0] + 1.4, y], label: String.fromCodePoint(65 + index) },
      index + 2,
    );
  }
}

function drawAxis(sheet: Sheet, { from, to, label }: { from: Point; to: Point; label: string }, order: number): void {
  const { context, time } = sheet;
  const progress = progressAt(time, inTurn(order, 7, AXES_START), 1.8);
  const isAcross = from[1] === to[1];
  const start: Point = isAcross ? [from[0] + BUBBLE, from[1]] : [from[0], from[1] + BUBBLE];
  setPencil(sheet, 0.8, inkOf(0.17));
  context.setLineDash([1.6, 0.35, 0.3, 0.35]);
  strokeLine(context, start, to, progress);
  context.setLineDash([]);
  setPencil(sheet, 0.9, inkOf(0.34 * progress));
  context.beginPath();
  context.arc(...from, BUBBLE, 0, Math.PI * 2);
  context.stroke();
  writeText(sheet, label, { at: from, angle: -sheet.tilt, pixels: 10, color: inkOf(0.55 * progress) });
}

export function drawMeasures(sheet: Sheet, { axes, size }: House): void {
  const [width, height] = size;
  const measures = [
    ...pairs(axes.across).map(([start, end]) => measure([start, height + NEAR], [end, height + NEAR])),
    measure([0, height + FAR], [width, height + FAR]),
    ...pairs(axes.down).map(([start, end]) => measure([width + NEAR, end], [width + NEAR, start])),
    measure([width + FAR, height], [width + FAR, 0]),
  ];
  for (const [index, item] of measures.entries()) {
    drawMeasure(sheet, item, progressAt(sheet.time, inTurn(index, measures.length, MEASURES_START), 1.2));
  }
}

function pairs(places: readonly number[]): Point[] {
  return places.slice(1).map((end, index) => [places[index] ?? end, end]);
}

function measure(from: Point, to: Point): Measure {
  return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) };
}

function drawMeasure(sheet: Sheet, { from, to, length }: Measure, progress: number): void {
  if (progress === 0) {
    return;
  }
  const { context } = sheet;
  const isFlat = from[1] === to[1];
  setPencil(sheet, 0.8, inkOf(0.3));
  strokeLine(context, from, to, progress);
  setPencil(sheet, 1.3, TICK);
  context.globalAlpha = progress;
  for (const [x, y] of [from, to]) {
    strokeLine(context, [x - 0.32, y + 0.32], [x + 0.32, y - 0.32]);
  }
  context.globalAlpha = 1;
  writeText(sheet, inFeet(length), {
    at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2],
    angle: isFlat ? 0 : -Math.PI / 2,
    pixels: 9.5,
    color: inkOf(0.55 * progress),
    lift: 8,
  });
}

function inFeet(length: number): string {
  const feet = Math.floor(length);
  return `${feet}′-${Math.round((length - feet) * 12)}″`;
}
