import { footprint, overlaps } from "../box.ts";
import type { Box } from "../box.ts";
import { distance } from "../geometry.ts";
import type { Room } from "../model.ts";
import type { FurnitureType, Piece } from "./catalog.ts";
import type { Layout } from "./layout.ts";
import { placesAlongWalls, placesBesideWalls, placesOnOpenFloor } from "./places.ts";
import { addBest } from "./placing.ts";
import type { ScoredPlace } from "./placing.ts";

const SMALLEST_ROOM_FOR_PLANT = 9;
const IN_CORNER = 0.12;
const SPACE_FOR_CHAIRS = [0.75, 0.55];
const LEAST_SPACE_FOR_CHAIRS = 0.35;

export function addInCorner(layout: Layout, room: Room, type: FurnitureType): void {
  addBest(layout, placesInCorner(layout, room, type));
}

export function placesInCorner(layout: Layout, room: Room, type: FurnitureType): ScoredPlace[] {
  return placesAlongWalls(layout, room, type).map(({ piece, fromCorner }) => ({
    piece,
    score: -fromCorner * 2 + layout.awayFromDoors(piece) * 0.1,
  }));
}

export function addPlant(layout: Layout, room: Room): void {
  if (room.area < SMALLEST_ROOM_FOR_PLANT) {
    return;
  }
  const corners = placesAlongWalls(layout, room, "plant").filter(({ fromCorner }) => fromCorner < IN_CORNER);
  addBest(
    layout,
    corners.map(({ piece }) => ({ piece, score: layout.awayFromDoors(piece) })),
  );
}

export function addTable(
  layout: Layout,
  room: Room,
  { types, keepClear }: { types: FurnitureType[]; keepClear?: Box | null },
): boolean {
  const isOutOfTheWay = (piece: Piece): boolean => !keepClear || !overlaps(footprint(piece), keepClear);
  const searches = [
    ...types.flatMap((type) => SPACE_FOR_CHAIRS.map((space) => () => placesOnOpenFloor(layout, room, type, space))),
    ...types.map((type) => () => placesBesideWalls(layout, room, type, LEAST_SPACE_FOR_CHAIRS)),
  ];
  return searches.some((findPlaces) => {
    const pieces = findPlaces().filter((piece) => isOutOfTheWay(piece));
    const middle = { x: average(pieces.map(({ at }) => at.x)), z: average(pieces.map(({ at }) => at.z)) };
    const best = addBest(
      layout,
      pieces.map((piece) => ({ piece, score: -distance(piece.at, middle) })),
    );
    return best !== null;
  });
}

function average(numbers: number[]): number {
  return numbers.reduce((sum, value) => sum + value, 0) / numbers.length;
}
