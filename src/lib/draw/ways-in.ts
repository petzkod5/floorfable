import { isOpenBelow } from "../house/level.ts";
import { edgesOf, isInside } from "../plan/geometry.ts";
import type { Segment } from "../plan/geometry.ts";
import { isIndoors } from "./between-rooms.ts";
import type { DrawnRoom, Sketch } from "./sketch.ts";
import { lengthOf, longerThan, shadowOn, without } from "./spans.ts";

const ON_WALL = 0.3;
const NARROWEST_WAY = 0.6;

export function roomsWithoutDoor(sketch: Sketch): DrawnRoom[] {
  return sketch.rooms.filter((room) => isIndoors(room) && !isOpenBelow(room) && !hasWayIn(sketch, room));
}

function hasWayIn({ walls, openings, stairs }: Sketch, { corners }: DrawnRoom): boolean {
  const edges = edgesOf(corners);
  const doors = openings.filter(({ kind }) => kind !== "window");
  return (
    edges.some((edge) => isOpenSide(edge, walls) || doors.some((door) => shadowOn(edge, door, ON_WALL).length > 0)) ||
    stairs.some(({ path }) => path.some((spot) => isInside(spot, corners)))
  );
}

function isOpenSide(edge: Segment, walls: Segment[]): boolean {
  const walled = walls.flatMap((wall) => shadowOn(edge, wall, ON_WALL));
  return without([{ from: 0, to: lengthOf(edge) }], walled).some(longerThan(NARROWEST_WAY));
}
