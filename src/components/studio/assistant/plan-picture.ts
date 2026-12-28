import type { Home } from "../../../lib/home/home.ts";
import { roomIdsOf } from "../../../lib/home/room-ids.ts";
import { climbsFrom } from "../../../lib/house/climbs.ts";
import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import type { Level } from "../../../lib/house/level.ts";
import { cornersOf } from "../../../lib/plan/box.ts";
import { asShown } from "../../../lib/plan/furniture/arrange.ts";
import { centroidOf } from "../../../lib/plan/geometry.ts";
import type { Bounds } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { AppError } from "../../app-error.ts";
import { boundsAround } from "../../stage/plan/plan-scale.ts";
import { pathAround } from "../../stage/plan/shapes.ts";
import { drawPiece } from "./draw-piece.ts";
import { drawWalls } from "./draw-walls.ts";
import { fillPath, PAPER, writeAt } from "./pen.ts";
import type { Pen } from "./pen.ts";

export type PlanPicture = { picture: string; legend: object };
type Subject = { home: Home; level: Level; units: Units };

const LONGEST_SIDE = 1200;
const START_OF_DATA = "base64,";
const ROOM = "#f1ede4";
const STAIRS = "#d5dbe2";
const ROOM_NAME = "#5b5346";
const WORDS_FOR_PICTURE =
  "Rooms are cream with their ids, walls are dark, painted walls have a line in their color, windows are blue, doors are green, stairs are grey, and furniture is white with a dark edge where its front is. Wall cabinets have a dashed edge and no fill. The top of the picture is the top of the plan.";

export async function drawPlanPicture({ home, level, units }: Subject): Promise<PlanPicture> {
  await document.fonts.ready;
  const bounds = boundsAround(level.placed, climbsFrom(home.house, level));
  const pixelsPerMeter = LONGEST_SIDE / Math.max(bounds.right - bounds.left, bounds.bottom - bounds.top);
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((bounds.right - bounds.left) * pixelsPerMeter);
  canvas.height = Math.ceil((bounds.bottom - bounds.top) * pixelsPerMeter);
  const pen = canvas.getContext("2d");
  if (!pen) {
    throw new AppError("This browser couldn't draw the plan.");
  }
  pen.fillStyle = PAPER;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.setTransform(pixelsPerMeter, 0, 0, pixelsPerMeter, -bounds.left * pixelsPerMeter, -bounds.top * pixelsPerMeter);
  drawFloor(pen, { home, level, units });
  const [, picture = ""] = canvas.toDataURL("image/png").split(START_OF_DATA);
  return { picture, legend: describePicture(level, bounds) };
}

function drawFloor(pen: Pen, { home, level, units }: Subject): void {
  const { rooms } = level.placed;
  const treads = climbsFrom(home.house, level).flatMap((climb) => climb.treads.map(({ box }) => cornersOf(box)));
  fillPath(pen, pathAround(rooms.map(({ corners }) => corners)), { fill: ROOM });
  fillPath(pen, pathAround(treads), { fill: STAIRS, edge: ROOM_NAME });
  drawWalls(pen, level, home.paint);
  const floor = floorToArrange(home.house, level);
  const pieces = floor.onShow.pieces.map((piece) => ({ piece, shown: asShown(piece, floor), units }));
  for (const named of pieces.toSorted((one, other) => one.shown.bottom - other.shown.bottom)) {
    drawPiece(pen, named);
  }
  const ids = roomIdsOf(rooms);
  for (const [index, { corners }] of rooms.entries()) {
    writeAt(pen, ids[index] ?? "", centroidOf(corners), { size: 0.26, color: ROOM_NAME });
  }
}

function describePicture({ storey }: Level, { left, right, top, bottom }: Bounds): object {
  const shown = { left, right, top, bottom };
  return { floor: storey, picture: WORDS_FOR_PICTURE, edgesInMeters: shown };
}
