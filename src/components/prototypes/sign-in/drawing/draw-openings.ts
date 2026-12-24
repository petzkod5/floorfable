import { directionOf } from "./house.ts";
import type { House, Opening } from "./house.ts";
import { inkOf, inTurn, progressAt, setPencil, strokeLine } from "./pencil.ts";
import type { Sheet } from "./pencil.ts";

type DrawOpening = (sheet: Sheet, opening: Opening, face: number, progress: number) => void;

const WINDOWS_START = [6.6, 8.8] as const;
const DOORS_START = [8.4, 10.8] as const;
const QUARTER = Math.PI / 2;

const DRAW: Record<Opening["kind"], DrawOpening> = {
  window: drawWindow,
  door: drawDoor,
  slider: drawSlider,
  gap: drawGap,
};

export function drawOpenings(sheet: Sheet, house: House): void {
  const { context, time } = sheet;
  const all = [...house.outer, ...house.inner].flatMap((wall) => wall.openings.map((opening) => ({ wall, opening })));
  for (const [index, { wall, opening }] of all.entries()) {
    const start = inTurn(index, all.length, opening.kind === "window" ? WINDOWS_START : DOORS_START);
    const progress = progressAt(time, start, opening.kind === "door" ? 1.9 : 1.2);
    if (progress > 0) {
      context.save();
      context.translate(...wall.from);
      context.rotate(directionOf(wall.from, wall.to));
      context.translate(opening.at, 0);
      DRAW[opening.kind](sheet, opening, wall.thickness / 2, progress);
      context.restore();
    }
  }
}

function drawWindow(sheet: Sheet, { width }: Opening, face: number, progress: number): void {
  setPencil(sheet, 0.9, inkOf(0.5));
  for (const offset of [-face, -face * 0.2, face * 0.2, face]) {
    const middle = width / 2;
    strokeLine(sheet.context, [middle, offset], [0, offset], progress);
    strokeLine(sheet.context, [middle, offset], [width, offset], progress);
  }
}

function drawDoor(sheet: Sheet, { width, hinge, side }: Opening, face: number, progress: number): void {
  const { context } = sheet;
  if (hinge === "end") {
    context.translate(width, 0);
    context.scale(-1, 1);
  }
  context.scale(1, side);
  context.translate(0, face);
  const angle = progress * QUARTER;
  setPencil(sheet, 0.8, inkOf(0.3));
  context.beginPath();
  context.arc(0, 0, width, 0, angle);
  context.stroke();
  context.rotate(angle);
  setPencil(sheet, 1.1, inkOf(0.68));
  context.strokeRect(0, -0.16, width, 0.16);
}

function drawSlider(sheet: Sheet, { width }: Opening, face: number, progress: number): void {
  const { context } = sheet;
  const panel = width / 2;
  setPencil(sheet, 0.8, inkOf(0.36));
  strokeLine(context, [0, -face], [width, -face], progress);
  strokeLine(context, [0, face], [width, face], progress);
  setPencil(sheet, 1, inkOf(0.6));
  context.globalAlpha = progress;
  context.strokeRect(0, 0.04, panel + 0.2, 0.2);
  context.strokeRect(width - panel - 0.2 - progress * panel * 0.55, -0.24, panel + 0.2, 0.2);
  context.globalAlpha = 1;
}

function drawGap(sheet: Sheet, { width }: Opening, face: number, progress: number): void {
  const { context } = sheet;
  setPencil(sheet, 0.8, inkOf(0.28));
  context.setLineDash([0.45, 0.35]);
  strokeLine(context, [0, -face], [width, -face], progress);
  strokeLine(context, [0, face], [width, face], progress);
  context.setLineDash([]);
}
