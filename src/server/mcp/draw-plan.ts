import { toRadians } from "../../lib/actions/inputs.ts";
import { describeFurniture } from "../../lib/home/describe-furniture.ts";
import type { PieceDescription } from "../../lib/home/describe-furniture.ts";
import { northOf } from "../../lib/home/describe-home.ts";
import { describeRoomIn } from "../../lib/home/describe-rooms.ts";
import type { OpenHome } from "../../lib/home/home.ts";
import { round, roundSpot } from "../../lib/home/tidy.ts";
import { compassFor } from "../../lib/home/where-in-room.ts";
import type { Level } from "../../lib/house/level.ts";
import { cornersOf, footprint, wallBox } from "../../lib/plan/box.ts";
import { boundsOf } from "../../lib/plan/geometry.ts";
import type { Spot } from "../../lib/plan/geometry.ts";
import { fillShape, newPaper, toPng } from "./paper.ts";
import type { Ink, Paper } from "./paper.ts";
import { writeMark } from "./write-mark.ts";

type Sheet = { paper: Paper; place: (spot: Spot) => Spot; perMeter: number; corner: Spot };
type Marked = { mark: string; id: string; name: string };
export type PlanPicture = {
  png: Buffer;
  legend: {
    floor: number;
    topLeft: Spot;
    pixelsPerMeter: number;
    rooms: Marked[];
    furniture: Marked[];
    colors: string;
  };
};

const LONGEST_SIDE = 1000;
const MOST_PER_METER = 80;
const MARGIN_METERS = 0.5;
const OUTLINE_METERS = 0.03;
const ROOM_DOT = 4;
const PIECE_DOT = 2;
const COLORS =
  "Walls are black, doors and passages orange, windows blue, stairs purple, furniture blue-grey. Outdoor areas are green.";

export async function drawPlan(opened: OpenHome, level: Level): Promise<PlanPicture> {
  const { rooms, walls } = level.placed;
  const sheet = newSheet([
    ...rooms.flatMap(({ corners }) => corners),
    ...walls.flatMap((wall) => cornersOf(wallBox(wall))),
  ]);
  drawBuilding(sheet, level);
  const furniture = describeFurniture(opened.home, level, compassFor(northOf(opened.view.sun)), opened.view.units);
  for (const piece of furniture.toSorted((one, other) => one.bottom - other.bottom)) {
    drawPiece(sheet, piece);
  }
  const { paper, place, perMeter, corner } = sheet;
  const described = rooms.flatMap((_, index) => describeRoomIn(level, index) ?? []);
  for (const [index, { middle }] of described.entries()) {
    writeMark(paper, { text: `R${index + 1}`, middle: place(middle), dot: ROOM_DOT, ink: "roomMark" });
  }
  for (const [index, { at }] of furniture.entries()) {
    writeMark(paper, { text: `${index + 1}`, middle: place(at), dot: PIECE_DOT, ink: "pieceMark" });
  }
  return {
    png: await toPng(paper),
    legend: {
      floor: level.storey,
      topLeft: roundSpot(corner),
      pixelsPerMeter: round(perMeter),
      rooms: described.map(({ id, name }, index) => ({ mark: `R${index + 1}`, id, name })),
      furniture: furniture.map(({ id, name }, index) => ({ mark: `${index + 1}`, id, name })),
      colors: COLORS,
    },
  };
}

function newSheet(spots: Spot[]): Sheet {
  const { left, right, top, bottom } = boundsOf(spots.length > 0 ? spots : [{ x: 0, z: 0 }]);
  const corner = { x: left - MARGIN_METERS, z: top - MARGIN_METERS };
  const [width, depth] = [right - left + 2 * MARGIN_METERS, bottom - top + 2 * MARGIN_METERS];
  const perMeter = Math.min(MOST_PER_METER, LONGEST_SIDE / Math.max(width, depth));
  return {
    paper: newPaper(Math.ceil(width * perMeter), Math.ceil(depth * perMeter)),
    place: ({ x, z }) => ({ x: (x - corner.x) * perMeter, z: (z - corner.z) * perMeter }),
    perMeter,
    corner,
  };
}

function drawBuilding(sheet: Sheet, { placed: { rooms, walls, stairs } }: Level): void {
  for (const { corners, kind } of rooms) {
    fill(sheet, corners, kind === "outdoor" ? "outdoors" : "room");
  }
  for (const { path, width } of stairs) {
    for (const [index, end] of path.entries()) {
      drawFlight(sheet, { start: path[index - 1] ?? end, end, width });
    }
  }
  for (const wall of walls) {
    fill(sheet, cornersOf(wallBox(wall)), "wall");
  }
  for (const wall of walls) {
    for (const opening of wall.openings) {
      fill(sheet, cornersOf(wallBox(wall, opening)), opening.kind === "window" ? "window" : "door");
    }
  }
}

function drawFlight(sheet: Sheet, { start, end, width }: { start: Spot; end: Spot; width: number }): void {
  const length = Math.hypot(end.x - start.x, end.z - start.z);
  if (length > 0) {
    const along = { x: (end.x - start.x) / length, z: (end.z - start.z) / length };
    const at = { x: (start.x + end.x) / 2, z: (start.z + end.z) / 2 };
    fill(sheet, cornersOf({ at, along, width: length, depth: width }), "stairs");
  }
}

function drawPiece(sheet: Sheet, { at, angle, width, depth }: PieceDescription): void {
  const box = footprint({ at, angle: toRadians(angle), width, depth });
  fill(sheet, cornersOf(box), "outline");
  fill(sheet, cornersOf({ ...box, width: width - 2 * OUTLINE_METERS, depth: depth - 2 * OUTLINE_METERS }), "furniture");
}

function fill({ paper, place }: Sheet, corners: Spot[], ink: Ink): void {
  fillShape(
    paper,
    corners.map((corner) => place(corner)),
    ink,
  );
}
