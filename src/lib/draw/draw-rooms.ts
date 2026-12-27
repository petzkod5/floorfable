import { signedArea } from "../house/cut.ts";
import { polygonArea } from "../plan/geometry.ts";
import { carryOpenings } from "./carry-openings.ts";
import { crossesItself, sharedArea } from "./outlines.ts";
import type { DrawnOpening, DrawnRoom, Sketch } from "./sketch.ts";
import { wallsAround } from "./walls-around.ts";
import type { NextRoom, NextWalls } from "./walls-around.ts";

export type Drawn = { refusal: string } | { refusal: null; sketch: Sketch; lost: number };
type NextParts = NextWalls & { openings: DrawnOpening[] };

export const MOST_ROOMS = 100;
const SMALLEST_ROOM = 0.5;
const MOST_SHARED = 0.3;

export function drawRooms(sketch: Sketch, next: NextRoom[], parts?: NextParts): Drawn {
  const refusal = findFault(sketch, next);
  if (refusal !== null) {
    return { refusal };
  }
  const walls = wallsAround(sketch, next, parts);
  const { openings, lost } = carryOpenings({ ...sketch, openings: parts?.openings ?? sketch.openings }, walls, next);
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
  const drawn = next.filter(({ room }) => !before.includes(room));
  const faults = drawn.map((one) => faultOf(one, before) ?? findOverlap(one, next, before));
  return faults.find((fault) => fault !== null) ?? null;
}

function faultOf({ room: { name, corners }, from, was }: NextRoom, before: DrawnRoom[]): string | null {
  const old = was && before[from ?? -1];
  const isInsideOut = old !== undefined && signedArea(corners) * signedArea(old.corners) < 0;
  if (corners.length < 3 || polygonArea(corners) < SMALLEST_ROOM || isInsideOut) {
    return `${name} would be too small to be a room.`;
  }
  return crossesItself(corners) ? `The outline of ${name} crosses itself. Give its corners in order around it.` : null;
}

function findOverlap({ room, from }: NextRoom, next: NextRoom[], before: DrawnRoom[]): string | null {
  const other = next
    .filter((one) => one.room !== room)
    .map((one) => ({
      name: one.room.name,
      shared: sharedArea(room.corners, one.room.corners),
      known: sharedBefore(before[from ?? -1], before[one.from ?? -1]),
    }))
    .find(({ shared, known }) => shared > known + MOST_SHARED);
  return other
    ? `${room.name} and ${other.name} would overlap by ${other.shared.toFixed(1)} m². Change both in one go if one takes space from the other.`
    : null;
}

function sharedBefore(room: DrawnRoom | undefined, other: DrawnRoom | undefined): number {
  return room && other && room !== other ? sharedArea(room.corners, other.corners) : 0;
}
