import type { House, Pattern } from "./house.ts";
import { inkOf, inTurn, PAPER, progressAt, setPencil, strokeLine, writeText } from "./pencil.ts";
import type { Sheet } from "./pencil.ts";

const PATTERNS_START = 9.4;
const PIECES_START = [10.2, 15.2] as const;
const PIECE_TAKES = 2.2;
const LONGEST_LINE = 34;
const NAMES_START = [14.4, 16] as const;

const paths = new Map<string, Path2D>();

export function drawPatterns(sheet: Sheet, { patterns }: House): void {
  const { context, time } = sheet;
  setPencil(sheet, 0.7, inkOf(0.13));
  for (const pattern of patterns) {
    drawPattern(context, pattern, progressAt(time, PATTERNS_START, 2.4));
  }
}

function drawPattern(context: CanvasRenderingContext2D, { corner, size, step }: Pattern, progress: number): void {
  const [left, top] = corner;
  const [width, height] = size;
  const [stepAcross, stepDown] = step;
  for (let across = stepAcross; across < width - 0.01; across += stepAcross) {
    strokeLine(context, [left + across, top], [left + across, top + height], progress);
  }
  for (let down = stepDown; down < height - 0.01; down += stepDown) {
    strokeLine(context, [left, top + down], [left + width, top + down], progress);
  }
}

export function drawPieces(sheet: Sheet, { pieces }: House): void {
  const { context, time } = sheet;
  setPencil(sheet, 0.95, inkOf(0.4));
  context.fillStyle = PAPER;
  for (const [index, { shape, at, turn }] of pieces.entries()) {
    const progress = progressAt(time, inTurn(index, pieces.length, PIECES_START), PIECE_TAKES);
    if (progress > 0) {
      context.save();
      context.translate(...at);
      context.rotate((turn * Math.PI) / 2);
      drawShape(context, pathOf(shape), progress);
      context.restore();
    }
  }
}

function drawShape(context: CanvasRenderingContext2D, path: Path2D, progress: number): void {
  context.globalAlpha = progress;
  context.fill(path);
  context.globalAlpha = 1;
  context.setLineDash(progress < 1 ? [progress * LONGEST_LINE, LONGEST_LINE * 2] : []);
  context.stroke(path);
}

function pathOf(shape: string): Path2D {
  const path = paths.get(shape) ?? new Path2D(shape);
  paths.set(shape, path);
  return path;
}

export function writeNames(sheet: Sheet, { rooms }: House): void {
  for (const [index, { name, at }] of rooms.entries()) {
    const progress = progressAt(sheet.time, inTurn(index, rooms.length, NAMES_START), 1.4);
    writeText(sheet, name.toUpperCase(), { at, angle: -sheet.tilt, pixels: 9.5, color: inkOf(0.55 * progress) });
  }
}
