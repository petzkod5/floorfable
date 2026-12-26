import type { Room } from "../model.ts";
import type { FurnitureType, Piece } from "./catalog.ts";
import { addPlant, placesInCorner } from "./extras.ts";
import type { Layout } from "./layout.ts";
import { placesAlongWalls } from "./places.ts";
import { addBest, addBestGroup } from "./placing.ts";
import type { ScoredGroup } from "./placing.ts";
import { facesOpeningView, nextTo, SIDES, stripBeside } from "./poses.ts";
import { groupsTogether } from "./together.ts";

const SMALLEST_ROOM_FOR_DOUBLE_BED = 8.5;
const SMALLEST_ROOM_FOR_DESK = 13;
const SPACE_TO_GET_IN = 0.5;
const WORTH_OF_NIGHTSTAND = 0.5;
const WORTH_OF_BEST_WARDROBE = 0.1;

export function furnishBedroom(layout: Layout, room: Room): void {
  const beds = [
    ...(room.area > SMALLEST_ROOM_FOR_DOUBLE_BED ? [bedsWithNightstands(layout, room, "double-bed", 2)] : []),
    bedsWithNightstands(layout, room, "single-bed", 0.2),
  ];
  const wardrobes = placesInCorner(layout, room, "wardrobe").map(({ piece, score }) => ({
    pieces: [piece],
    score: score * WORTH_OF_BEST_WARDROBE,
  }));
  const hasBed = beds.some(
    (groups) => addBestGroup(layout, groupsTogether([groups, wardrobes])) ?? addBestGroup(layout, groups),
  );
  if (!hasBed) {
    return;
  }
  if (room.area > SMALLEST_ROOM_FOR_DESK) {
    addDesk(layout, room);
  }
  addPlant(layout, room);
}

function bedsWithNightstands(layout: Layout, room: Room, type: FurnitureType, worthOfFreeSide: number): ScoredGroup[] {
  return placesAlongWalls(layout, room, type).flatMap(({ piece, fromMiddle }) => {
    const freeSides = SIDES.filter((side) => layout.isFree(stripBeside(piece, side, SPACE_TO_GET_IN), room)).length;
    const score =
      freeSides * worthOfFreeSide -
      fromMiddle * 0.8 +
      layout.awayFromDoors(piece) * 0.3 -
      (layout.isUnderWindow(piece) ? 0.5 : 0) +
      facesOpeningView(piece) * 0.8;
    return freeSides > 0 ? withNightstands(layout, room, piece, score) : [];
  });
}

function withNightstands(layout: Layout, room: Room, bed: Piece, score: number): ScoredGroup[] {
  const nightstands = SIDES.map((side) => nextTo(bed, "nightstand", side)).filter((piece) => layout.fits(piece, room));
  const choices = nightstands.length > 0 ? [nightstands, []] : [[]];
  return choices.map((beside) => ({ pieces: [bed, ...beside], score: score + beside.length * WORTH_OF_NIGHTSTAND }));
}

function addDesk(layout: Layout, room: Room): void {
  addBest(
    layout,
    placesAlongWalls(layout, room, "desk").map(({ piece, fromCorner }) => ({
      piece,
      score: (layout.isUnderWindow(piece) ? 1 : 0) - fromCorner * 0.5,
    })),
  );
}
