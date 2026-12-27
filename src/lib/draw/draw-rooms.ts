import { polygonArea } from "../plan/geometry.ts";
import { carryOpenings } from "./carry-openings.ts";
import { crossesItself, sharedArea } from "./outlines.ts";
import type { DrawnRoom, Sketch } from "./sketch.ts";
import { wallsAround } from "./walls-around.ts";
import type { NextRoom } from "./walls-around.ts";

type Drawn = { refusal: string } | { refusal: null; sketch: Sketch; lost: number };

export const MOST_ROOMS = 100;
const SMALLEST_ROOM = 0.5;
const MOST_SHARED = 0.3;

export function drawRooms(sketch: Sketch, next: NextRoom[]): Drawn {
  const refusal = findFault(sketch, next);
  if (refusal !== null) {
    return { refusal };
  }
  const walls = wallsAround(sketch, next);
  const { openings, lost } = carryOpenings(sketch, walls, next);
  return { refusal: null, sketch: { ...sketch, walls, openings, rooms: next.map(({ room }) => room) }, lost };
}

function findFault({ rooms: before }: Sketch, next: NextRoom[]): string | null {
  const rooms = next.map(({ room }) => room);
  if (rooms.length > MOST_ROOMS) {
    return `A floor has room for ${MOST_ROOMS} rooms.`;
  }
  if (!rooms.some(({ kind }) => kind !== "outdoor")) {
    return "A floor needs at least one room indoors.";
  }
  const drawn = rooms.filter((room) => !before.includes(room));
  return drawn.map((room) => faultOf(room) ?? findOverlap(room, rooms)).find((fault) => fault !== null) ?? null;
}

function faultOf({ name, corners }: DrawnRoom): string | null {
  if (corners.length < 3 || polygonArea(corners) < SMALLEST_ROOM) {
    return `${name} would be too small to be a room.`;
  }
  return crossesItself(corners) ? `The outline of ${name} crosses itself. Give its corners in order around it.` : null;
}

function findOverlap(room: DrawnRoom, rooms: DrawnRoom[]): string | null {
  const other = rooms
    .filter((one) => one !== room)
    .map((one) => ({ name: one.name, shared: sharedArea(room.corners, one.corners) }))
    .find(({ shared }) => shared > MOST_SHARED);
  return other
    ? `${room.name} and ${other.name} would overlap by ${other.shared.toFixed(1)} m². Change both in one go if one takes space from the other.`
    : null;
}
