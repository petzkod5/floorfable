import type { ArrangedPiece } from "../arrangement.ts";
import { distanceToBox, facing, footprint } from "../plan/box.ts";
import { asShown, checkerFor } from "../plan/furniture/arrange.ts";
import type { FloorToArrange, Place } from "../plan/furniture/arrange.ts";
import { isRug } from "../plan/furniture/catalog.ts";
import { isHanging } from "../plan/furniture/hanging.ts";
import { snapToWall } from "../plan/furniture/snap-to-wall.ts";
import { alongLongestSide } from "../plan/furniture/turn-by-room.ts";
import { boundsOf, distance } from "../plan/geometry.ts";
import type { Bounds, Spot } from "../plan/geometry.ts";
import { BODY_RADIUS, forward } from "../plan/walk.ts";
import { widen } from "./extent.ts";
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
  for (const at of spotsAround(person, corners ? boundsOf(corners) : widen(boundsOf([person]), REACH_WITHOUT_ROOM))) {
    const isHere = roomAt(level, at, null) === person.room;
    const places = isHanging(piece)
      ? [snapToWall(floor, piece, { at, angle: firstAngle })]
      : anglesAt(at, person, firstAngle, angle === null).map((turned) => ({ at, angle: turned }));
    const free = isHere ? places.find((place) => isFree(place)) : undefined;
    if (free) {
      return free;
    }
  }
  return null;
}

function anglesAt(at: Spot, person: Person, first: number, mayFacePerson: boolean): number[] {
  const turns = quarterTurns(first);
  return mayFacePerson
    ? turns.toSorted((one, other) => turnedAway(one, at, person) - turnedAway(other, at, person))
    : turns;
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

export function quarterTurns(angle: number): number[] {
  return [0, 1, 3, 2].map((quarters) => angle + (quarters * Math.PI) / 2);
}

function turnedAway(angle: number, at: Spot, person: Spot): number {
  const front = facing(angle);
  return front.x * (at.x - person.x) + front.z * (at.z - person.z);
}
