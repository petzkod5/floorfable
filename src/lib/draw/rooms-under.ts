import { convexParts, takeOut } from "../house/cut.ts";
import { hasFloorToLay } from "../house/level.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Room } from "../plan/model.ts";
import { breadthOf } from "./area-outline.ts";

const UNDER_A_WALL = 0.1;

export function roomsUnder(corners: Spot[], rooms: Room[]): number[] {
  const least = Math.min(UNDER_A_WALL, breadthOf(corners) / 4);
  const smallestFirst = rooms
    .map((room, index) => ({ room, index }))
    .toSorted((first, second) => first.room.area - second.room.area);
  const under: number[] = [];
  let left = convexParts(corners);
  for (const { room, index } of smallestFirst) {
    const { inside, outside } = takeOut(left, room.corners);
    left = outside;
    if (hasFloorToLay(room) && inside.some((piece) => breadthOf(piece) > least)) {
      under.push(index);
    }
  }
  return under.toSorted((first, second) => first - second);
}
