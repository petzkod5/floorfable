import type { FloorToArrange } from "../plan/furniture/arrange.ts";
import { placeOf } from "../plan/furniture/arrange.ts";
import { boundsOf, distance, middleOf } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Level } from "./level.ts";
import { roomAt } from "./room-at.ts";

type Stop = { id: string; rank: number; clock: number };

const MIDDLE_OF_HOME = { x: 0, z: 0 };
const THIRD = 1 / 3;

export function tourOf(level: Level, floor: FloorToArrange, here: number | null): string[] {
  const start = middleOfRoom(level, here);
  const stops = floor.onShow.pieces.map((piece): Stop => {
    const { at } = placeOf(piece, floor);
    const room = roomAt(level, at, null);
    const middle = middleOfRoom(level, room);
    const isLast = room === null && here !== null;
    return {
      id: piece.id,
      rank: isLast ? Infinity : distance(start, middle),
      clock: Math.atan2(at.z - middle.z, at.x - middle.x),
    };
  });
  return stops
    .toSorted((first, second) => (first.rank === second.rank ? first.clock - second.clock : first.rank - second.rank))
    .map(({ id }) => id);
}

export function describeSpot(level: Level, at: Spot): string {
  const room = level.placed.rooms[roomAt(level, at, null) ?? -1];
  if (!room) {
    return "between the rooms";
  }
  const { left, right, top, bottom } = boundsOf(room.corners);
  const down = part((at.z - top) / (bottom - top), ["top", "bottom"]);
  const across = part((at.x - left) / (right - left), ["left", "right"]);
  const words = [down, across].filter((word) => word !== null).join(" ");
  return `${room.name}, ${words === "" ? "middle" : words}`;
}

function part(share: number, [low, high]: [string, string]): string | null {
  if (share < THIRD) {
    return low;
  }
  return share > 1 - THIRD ? high : null;
}

function middleOfRoom({ placed }: Level, room: number | null): Spot {
  const corners = placed.rooms[room ?? -1]?.corners;
  if (!corners) {
    return MIDDLE_OF_HOME;
  }
  const { left, right, top, bottom } = boundsOf(corners);
  return middleOf({ start: { x: left, z: top }, end: { x: right, z: bottom } });
}
