import { isIndoors } from "./between-rooms.ts";
import { matchEdges } from "./follow-edges.ts";
import type { DrawnRoom } from "./sketch.ts";
import type { NextRoom } from "./walls-around.ts";

export function followOutline(before: DrawnRoom, from: number, room: DrawnRoom): NextRoom {
  const hasSameWalls = isIndoors(before) === isIndoors(room);
  const was = hasSameWalls ? matchEdges(before.corners, room.corners) : undefined;
  return { from, room, ...(was && { was }) };
}
