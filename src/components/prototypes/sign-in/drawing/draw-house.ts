import { itemAt } from "../../../../lib/item-at.ts";
import type { Frame, Painting } from "../playback.ts";
import { drawPatterns, drawPieces, writeNames } from "./draw-contents.ts";
import { drawAxes, drawMeasures } from "./draw-measures.ts";
import { drawOpenings } from "./draw-openings.ts";
import { drawWalls } from "./draw-walls.ts";
import type { House } from "./house.ts";
import { COURTYARD_HOUSE } from "./houses/courtyard-house.ts";
import { LONG_HOUSE } from "./houses/long-house.ts";
import { MUSIC_HOUSE } from "./houses/music-house.ts";
import { TWO_FLATS } from "./houses/two-flats.ts";
import { PAPER, progressAt } from "./pencil.ts";
import type { Sheet } from "./pencil.ts";

const HOUSES = [LONG_HOUSE, COURTYARD_HOUSE, TWO_FLATS, MUSIC_HOUSE];
const DRAWN_AT = 17.6;
const FADES_AT = 26;
const FADE_TAKES = 1.8;
const HOUSE_TAKES = FADES_AT + FADE_TAKES;

export const DRAWN_HOUSES: Painting = {
  paint: paintHouse,
  stillAt: DRAWN_AT,
  isResting: (seconds) => seconds % HOUSE_TAKES > DRAWN_AT && seconds % HOUSE_TAKES < FADES_AT,
};

function paintHouse(context: CanvasRenderingContext2D, frame: Frame): void {
  const { width, height, seconds } = frame;
  const house = itemAt(HOUSES, Math.floor(seconds / HOUSE_TAKES) % HOUSES.length);
  const time = seconds % HOUSE_TAKES;
  context.fillStyle = PAPER;
  context.fillRect(0, 0, width, height);
  context.save();
  drawSheet(layOut(context, frame, house, time), house);
  context.restore();
  context.globalAlpha = progressAt(time, FADES_AT, FADE_TAKES);
  context.fillStyle = PAPER;
  context.fillRect(0, 0, width, height);
  context.globalAlpha = 1;
}

function layOut(context: CanvasRenderingContext2D, { width, height }: Frame, { size }: House, time: number): Sheet {
  const isUpright = height > width;
  const [across, down] = isUpright ? [size[1] + 2.6, size[0] + 11] : [size[0] + 12, size[1] + 12];
  const scale = Math.min(width / across, height / down);
  const tilt = isUpright ? Math.PI / 2 : 0;
  context.translate(width / 2, height / 2);
  context.rotate(tilt);
  context.scale(scale, scale);
  context.translate(-size[0] / 2, -size[1] / 2);
  return { context, scale, tilt, time };
}

function drawSheet(sheet: Sheet, house: House): void {
  drawAxes(sheet, house);
  drawPatterns(sheet, house);
  drawPieces(sheet, house);
  sheet.context.setLineDash([]);
  drawWalls(sheet, house);
  drawOpenings(sheet, house);
  drawMeasures(sheet, house);
  writeNames(sheet, house);
}
