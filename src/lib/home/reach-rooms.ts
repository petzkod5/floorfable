import { gapToLine } from "../draw/spans.ts";
import type { House } from "../house/house.ts";
import type { Level } from "../house/level.ts";
import { barriersAt, groundsOf, levelOf, walk } from "../house/walk-house.ts";
import type { Grounds } from "../house/walk-house.ts";
import { distanceToBox } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import { findLanding } from "../plan/entrance.ts";
import { findFrontDoors } from "../plan/front-doors.ts";
import { distance, isInside } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Room } from "../plan/model.ts";
import type { Point } from "../plan/path.ts";
import { isUnderRoof } from "../plan/roof.ts";
import type { Barrier } from "../plan/walk.ts";

type Stand = { at: Point; level: Level };
export type Reach = { hasFrontDoor: boolean; reached: Set<Room> };

const STRIDE = 0.24;
const CELL = 0.11;
const PATCH = 2;
const NEAR_PATCH = 2.2;
const ON_THE_FLOOR = 0.1;
const LEAST_PROGRESS = 0.05;
const HEIGHTS_APART = 0.5;
const WAYS: Spot[] = [
  { x: STRIDE, z: 0 },
  { x: -STRIDE, z: 0 },
  { x: 0, z: STRIDE },
  { x: 0, z: -STRIDE },
];

export function reachRooms(house: House): Reach {
  const grounds = groundsOf(house, []);
  const groundsNear = splitGrounds(grounds);
  const doorsteps = findDoorsteps(grounds);
  const seen = new Set<string>();
  const reached = new Set<Room>();
  const waiting = doorsteps.slice(0, 1);
  for (let stand = waiting.pop(); stand; stand = waiting.pop()) {
    const key = keyOf(stand);
    if (!seen.has(key)) {
      seen.add(key);
      noteRoom(stand, reached);
      waiting.push(...nextStands(stand, groundsNear(stand.at)));
    }
  }
  return { hasFrontDoor: doorsteps.length > 0, reached };
}

function findDoorsteps(grounds: Grounds): Stand[] {
  const { ground } = grounds.house;
  const barriers = barriersAt(grounds.barriers, ground.base);
  return findFrontDoors(ground.placed, ground.cover).flatMap((door) => {
    const spot = findLanding(door, barriers);
    return spot ? [{ at: { ...spot, y: ground.base }, level: ground }] : [];
  });
}

function splitGrounds(grounds: Grounds): (spot: Spot) => Grounds {
  const patches = new Map<string, Grounds>();
  return ({ x, z }) => {
    const middle = { x: Math.round(x / PATCH) * PATCH, z: Math.round(z / PATCH) * PATCH };
    const key = `${middle.x} ${middle.z}`;
    const known = patches.get(key);
    if (known) {
      return known;
    }
    const isNear = (barrier: Barrier): boolean => gapToLine(barrier, middle) < NEAR_PATCH + barrier.halfThickness;
    const patch = {
      ...grounds,
      house: onlyNear(grounds.house, middle),
      barriers: grounds.barriers.filter((barrier) => isNear(barrier)),
    };
    patches.set(key, patch);
    return patch;
  };
}

function onlyNear(house: House, middle: Spot): House {
  const isNear = (box: Box): boolean => distanceToBox(middle, box) < NEAR_PATCH;
  return {
    ...house,
    stairs: house.stairs.filter(({ ramps }) => ramps.some(({ box }) => isNear(box))),
    wells: house.wells.filter(({ box }) => isNear(box)),
  };
}

function nextStands({ at, level }: Stand, grounds: Grounds): Stand[] {
  return WAYS.map((way) => walk(at, way, grounds))
    .filter((next) => distance(at, next) > LEAST_PROGRESS)
    .map((next) => ({ at: next, level: levelOf(grounds.house, next.y, level) }))
    .filter((stand) => isIndoors(stand));
}

function isIndoors({ at, level: { placed, cover } }: Stand): boolean {
  const room = placed.rooms.find(({ corners }) => isInside(at, corners));
  return room ? room.kind !== "outdoor" : isUnderRoof(at, cover);
}

function noteRoom({ at, level }: Stand, reached: Set<Room>): void {
  if (Math.abs(at.y - level.base) < ON_THE_FLOOR) {
    for (const room of level.placed.rooms.filter(({ corners }) => isInside(at, corners))) {
      reached.add(room);
    }
  }
}

function keyOf({ at: { x, y, z }, level }: Stand): string {
  return [level.storey, Math.round(x / CELL), Math.round(y / HEIGHTS_APART), Math.round(z / CELL)].join(" ");
}
