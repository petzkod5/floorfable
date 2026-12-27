import type { ArrangedPiece } from "../arrangement.ts";
import { distanceToBox, facing, footprint, outlineOf } from "../plan/box.ts";
import { asShown, checkerFor } from "../plan/furniture/arrange.ts";
import type { FloorToArrange, Place } from "../plan/furniture/arrange.ts";
import { isRug } from "../plan/furniture/catalog.ts";
import { boundsOf, distance } from "../plan/geometry.ts";
import type { Bounds, Spot } from "../plan/geometry.ts";
import { BODY_RADIUS, forward } from "../plan/walk.ts";
import type { Level } from "./level.ts";
import { roomAt } from "./room-at.ts";

type Person = Spot & { heading: number; room: number | null };
type Search = { level: Level; floor: FloorToArrange; piece: ArrangedPiece; person: Person; angle: number | null };

const FINEST_STEP = 0.1;
const MOST_SPOTS = 3000;
const REACH_WITHOUT_ROOM = 3;
const BEHIND_COSTS = 0.25;
const ELBOW_ROOM = 0.1;

export function nearestPlace({ level, floor, piece, person, angle }: Search): Place | null {
  const corners = level.placed.rooms[person.room ?? -1]?.corners ?? null;
  const refusalAt = checkerFor(floor, piece);
  const size = asShown(piece, floor);
  const firstAngle = angle ?? alongLongestSide(corners);
  const isClearOfPerson = (place: Place): boolean =>
    isRug(size) || distanceToBox(person, footprint({ ...size, ...place })) > BODY_RADIUS + ELBOW_ROOM;
  const isFree = (place: Place): boolean => isClearOfPerson(place) && refusalAt(place) === null;
  for (const at of spotsAround(person, corners ? boundsOf(corners) : boundsBeside(person))) {
    const turns = roomAt(level, at, null) === person.room ? quarterTurns(firstAngle) : [];
    const angles =
      angle === null
        ? turns.toSorted((one, other) => turnedAway(one, at, person) - turnedAway(other, at, person))
        : turns;
    const free = angles.map((turned) => ({ at, angle: turned })).find((place) => isFree(place));
    if (free) {
      return free;
    }
  }
  return null;
}

function spotsAround(person: Person, { left, right, top, bottom }: Bounds): Spot[] {
  const step = Math.max(FINEST_STEP, Math.sqrt(((right - left) * (bottom - top)) / MOST_SPOTS));
  const ahead = forward(person.heading);
  const cost = (spot: Spot): number => {
    const reach = distance(person, spot);
    const onwards = (spot.x - person.x) * ahead.x + (spot.z - person.z) * ahead.z;
    return reach + BEHIND_COSTS * (1 - onwards / Math.max(reach, FINEST_STEP));
  };
  const spots: { spot: Spot; cost: number }[] = [];
  for (let x = left + step / 2; x < right; x += step) {
    for (let z = top + step / 2; z < bottom; z += step) {
      spots.push({ spot: { x, z }, cost: cost({ x, z }) });
    }
  }
  return spots.toSorted((first, second) => first.cost - second.cost).map(({ spot }) => spot);
}

function boundsBeside({ x, z }: Spot): Bounds {
  return {
    left: x - REACH_WITHOUT_ROOM,
    right: x + REACH_WITHOUT_ROOM,
    top: z - REACH_WITHOUT_ROOM,
    bottom: z + REACH_WITHOUT_ROOM,
  };
}

export function alongLongestSide(corners: Spot[] | null): number {
  const [longest] = corners ? outlineOf(corners).edges.toSorted((first, second) => second.width - first.width) : [];
  return longest ? Math.atan2(-longest.along.z, longest.along.x) : 0;
}

export function quarterTurns(angle: number): number[] {
  return [0, 1, 3, 2].map((quarters) => angle + (quarters * Math.PI) / 2);
}

function turnedAway(angle: number, at: Spot, person: Spot): number {
  const front = facing(angle);
  return front.x * (at.x - person.x) + front.z * (at.z - person.z);
}
