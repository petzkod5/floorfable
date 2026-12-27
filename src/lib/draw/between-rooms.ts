import { isInside, middleOf } from "../plan/geometry.ts";
import type { Segment } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import type { DrawnRoom } from "./sketch.ts";
import { acrossLine } from "./spans.ts";

const LOOK_DISTANCE = 0.25;

export function isIndoors({ kind }: DrawnRoom): boolean {
  return kind !== "outdoor";
}

export function isBetweenRooms(part: Segment, thickness: number, rooms: DrawnRoom[]): boolean {
  const indoors = rooms.filter((room) => isIndoors(room));
  return roomsBeside(part, thickness, indoors).every((room) => room !== null);
}

export function roomsBeside(part: Segment, thickness: number, rooms: DrawnRoom[]): (DrawnRoom | null)[] {
  const across = acrossLine(part);
  return [-1, 1].map((side) => {
    const spot = away(middleOf(part), across, side * (thickness / 2 + LOOK_DISTANCE));
    return rooms.find(({ corners }) => isInside(spot, corners)) ?? null;
  });
}
