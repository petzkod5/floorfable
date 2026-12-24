import { itemAt } from "../../../../lib/item-at.ts";
import { directionOf, lengthOf } from "./house.ts";
import type { House, Wall } from "./house.ts";
import { inkOf, inTurn, progressAt, WALL_FILL, WALL_LINE } from "./pencil.ts";
import type { Sheet } from "./pencil.ts";

type Run = { wall: Wall; reach: number };

const OUTER_STARTS = 1.1;
const OUTER_TAKES = 5.2;
const INNER_STARTS = [5, 7.6] as const;
const LINE_PIXELS = 1.5;
const HATCH_PIXELS = 7;

export function drawWalls(sheet: Sheet, house: House): void {
  const { context, scale, time } = sheet;
  const outer = outerRuns(house.outer, time);
  const runs = [...outer, ...innerRuns(house.inner, time)];
  const edge = LINE_PIXELS / scale;
  context.strokeStyle = WALL_LINE;
  strokeRuns(context, runs, edge);
  context.strokeStyle = WALL_FILL;
  strokeRuns(context, runs, 0);
  const hatch = makeHatch(sheet);
  if (hatch) {
    context.globalAlpha = progressAt(time, 6.4, 2.4);
    context.strokeStyle = hatch;
    context.lineWidth = itemAt(house.outer, 0).thickness;
    context.stroke(pathAlong(outer));
    context.globalAlpha = 1;
  }
}

function outerRuns(walls: readonly Wall[], time: number): Run[] {
  const total = walls.reduce((sum, wall) => sum + lengthOf(wall), 0);
  let left = progressAt(time, OUTER_STARTS, OUTER_TAKES) * total;
  return walls.map((wall) => {
    const reach = Math.min(left, lengthOf(wall));
    left -= reach;
    return { wall, reach };
  });
}

function innerRuns(walls: readonly Wall[], time: number): Run[] {
  return walls.map((wall, index) => {
    const length = lengthOf(wall);
    const start = inTurn(index, walls.length, INNER_STARTS);
    return { wall, reach: progressAt(time, start, 0.7 + length / 20) * length };
  });
}

function strokeRuns(context: CanvasRenderingContext2D, runs: readonly Run[], edge: number): void {
  for (const { wall, reach } of runs) {
    if (reach > 0) {
      context.save();
      context.translate(...wall.from);
      context.rotate(directionOf(wall.from, wall.to));
      context.lineWidth = wall.thickness + 2 * edge;
      context.beginPath();
      for (const [start, end] of solidParts(wall, reach)) {
        context.moveTo(start - edge, 0);
        context.lineTo(end + edge, 0);
      }
      context.stroke();
      context.restore();
    }
  }
}

function pathAlong(runs: readonly Run[]): Path2D {
  const path = new Path2D();
  for (const { wall, reach } of runs) {
    const [x, y] = wall.from;
    const direction = directionOf(wall.from, wall.to);
    for (const [start, end] of reach > 0 ? solidParts(wall, reach) : []) {
      path.moveTo(x + Math.cos(direction) * start, y + Math.sin(direction) * start);
      path.lineTo(x + Math.cos(direction) * end, y + Math.sin(direction) * end);
    }
  }
  return path;
}

function solidParts(wall: Wall, reach: number): [number, number][] {
  const length = lengthOf(wall);
  const [before, after] = wall.overrun;
  const starts = [-before, ...wall.openings.map(({ at, width }) => at + width)];
  const ends = [...wall.openings.map(({ at }) => at), length + after];
  return starts.flatMap((start, index) => {
    const end = Math.min(ends[index] ?? length, reach >= length ? length + after : reach);
    return end > start ? [[start, end] as [number, number]] : [];
  });
}

function makeHatch({ context, scale }: Sheet): CanvasPattern | null {
  const tile = new OffscreenCanvas(HATCH_PIXELS * 2, HATCH_PIXELS * 2);
  const pencil = tile.getContext("2d");
  if (pencil) {
    drawHatchTile(pencil, tile.width);
  }
  const pattern = context.createPattern(tile, "repeat");
  pattern?.setTransform(new DOMMatrix().scale(0.5 / scale));
  return pattern;
}

function drawHatchTile(pencil: OffscreenCanvasRenderingContext2D, size: number): void {
  pencil.strokeStyle = inkOf(0.26);
  pencil.lineWidth = 1.4;
  pencil.beginPath();
  for (const shift of [-1, 0, 1]) {
    pencil.moveTo((shift - 0.25) * size, size * 1.25);
    pencil.lineTo((shift + 1.25) * size, -size * 0.25);
  }
  pencil.stroke();
}
