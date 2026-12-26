import { itemAt } from "../../item-at.ts";
import type { Room } from "../model.ts";
import type { FurnitureType } from "./catalog.ts";
import { addInCorner, addPlant, addTable } from "./extras.ts";
import type { Layout } from "./layout.ts";
import { isOnlyToilet } from "./only-toilet.ts";
import { placesAlongWalls } from "./places.ts";
import { addBest, addBestGroup } from "./placing.ts";
import type { ScoredGroup } from "./placing.ts";
import { rowsAlongWalls } from "./rows.ts";
import { groupsTogether } from "./together.ts";

const SMALLEST_ROOM_FOR_BATHTUB = 4;
const LAUNDRY_ROWS: FurnitureType[][] = [["washer", "dryer", "counter"], ["washer", "dryer"], ["washer"]];

export function furnishDiningRoom(layout: Layout, room: Room): void {
  if (!addTable(layout, room, { types: ["table-for-six", "table-for-four", "table-for-two"] })) {
    return;
  }
  addBest(
    layout,
    placesAlongWalls(layout, room, "sideboard").map(({ piece, fromMiddle }) => ({ piece, score: -fromMiddle })),
  );
  addPlant(layout, room);
}

export function furnishBathroom(layout: Layout, room: Room): void {
  const toilets = placesAlongWalls(layout, room, "toilet").map(({ piece, fromCorner }) => ({
    pieces: [piece],
    score: layout.awayFromDoors(piece) * 0.3 - fromCorner * 0.3,
  }));
  const washbasins = placesAlongWalls(layout, room, "washbasin").map(({ piece, fromMiddle }) => ({
    pieces: [piece],
    score: -fromMiddle * 0.3 - (layout.isUnderWindow(piece) ? 0.3 : 0),
  }));
  const essentials = [toilets, washbasins];
  const withPlaceToWash = placesToWash(layout, room).map((places) => [places, ...essentials]);
  [...withPlaceToWash, essentials, [toilets], [washbasins]].some((choices) =>
    addBestGroup(layout, groupsTogether(choices)),
  );
}

function placesToWash(layout: Layout, room: Room): ScoredGroup[][] {
  if (isOnlyToilet(room)) {
    return [];
  }
  const types: FurnitureType[] = room.area > SMALLEST_ROOM_FOR_BATHTUB ? ["bathtub", "shower"] : ["shower"];
  return types.map((type) =>
    placesAlongWalls(layout, room, type).map(({ piece, fromCorner }) => ({
      pieces: [piece],
      score: -fromCorner * 2 + layout.awayFromDoors(piece) * 0.4,
    })),
  );
}

export function furnishLaundry(layout: Layout, room: Room): void {
  LAUNDRY_ROWS.some((types) =>
    addBestGroup(
      layout,
      rowsAlongWalls(layout, room, types).map(({ pieces, fromCorner }) => ({
        pieces,
        score: -Math.min(fromCorner.first, fromCorner.last) + layout.awayFromDoors(itemAt(pieces, 0)) * 0.1,
      })),
    ),
  );
}

export function furnishOffice(layout: Layout, room: Room): void {
  const desk = addBest(
    layout,
    placesAlongWalls(layout, room, "desk").map(({ piece, fromMiddle }) => ({
      piece,
      score: (layout.isUnderWindow(piece) ? 1 : 0) - fromMiddle * 0.5 + layout.awayFromDoors(piece) * 0.1,
    })),
  );
  if (desk) {
    addInCorner(layout, room, "bookcase");
    addPlant(layout, room);
  }
}
