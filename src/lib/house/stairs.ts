import { itemAt } from "../item-at.ts";
import { cornersOf } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import type { Spot } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import { isFloorAt, STOREY_HEIGHT } from "./level.ts";
import type { Hole, Level } from "./level.ts";
import { directionFrom, partOf, rampsAlong } from "./ramps.ts";
import type { Leg, Ramp } from "./ramps.ts";

export type HouseStair = { ramps: Ramp[]; bottom: number; top: number; isOpen: boolean; startsOutside: boolean };

const HEADROOM = 2.2;
const NEXT_STEP = 0.3;
const FARTHEST_DOOR = 3;
const SEARCH_STEP = 0.02;
const CLEARANCE = 0.9;

export function placeStair(leg: Leg, level: Level, above?: Level): HouseStair {
  const bottom = level.base;
  const top = bottom + STOREY_HEIGHT;
  const ramps = rampsAlong(leg, { bottom, top });
  const lobby = level.base < 0 ? outsideLobby(leg, level) : null;
  const canStart = lobby !== null || isFloorAt(level, beyond(leg.path.toReversed()));
  const canArrive = above !== undefined && isFloorAt(above, beyond(leg.path));
  return {
    ramps: lobby ? [lobby, ...ramps] : ramps,
    bottom,
    top,
    isOpen: canStart && canArrive,
    startsOutside: lobby !== null,
  };
}

export function stairwell(stair: HouseStair): Hole[] {
  const boxes = stairOpening(stair);
  return boxes.map((box, index) => ({
    corners: cornersOf(box),
    exit: index === boxes.length - 1 ? 1 : null,
    hasRail: true,
    walledSides: [],
  }));
}

export function stairOpening({ ramps, top }: HouseStair): Box[] {
  const lowest = top - HEADROOM;
  return ramps
    .filter(({ high }) => high > lowest)
    .map(({ box, low, high }) => partOf(box, high > low ? Math.max(0, (lowest - low) / (high - low)) : 0, 1));
}

export function clearOfStairs(stairs: HouseStair[], base: number): Box[] {
  return stairs.flatMap(({ ramps, bottom, top }) => {
    if (bottom === base) {
      return ramps.map(({ box }, index) => (index === 0 ? partOf(box, -CLEARANCE / box.width, 1) : box));
    }
    return top === base
      ? ramps.map(({ box }, index) => (index === ramps.length - 1 ? partOf(box, 0, 1 + CLEARANCE / box.width) : box))
      : [];
  });
}

function outsideLobby({ path, width }: Leg, level: Level): Ramp | null {
  const start = itemAt(path, 0);
  const along = directionFrom(start, itemAt(path, 1));
  if (isFloorAt(level, start)) {
    return null;
  }
  for (let reach = SEARCH_STEP; reach < FARTHEST_DOOR; reach += SEARCH_STEP) {
    if (isFloorAt(level, away(start, along, -reach))) {
      const box = { at: away(start, along, -reach / 2), along, width: reach, depth: width };
      return { box, low: level.base, high: level.base };
    }
  }
  return null;
}

function beyond(path: Spot[]): Spot {
  const end = itemAt(path, -1);
  return away(end, directionFrom(itemAt(path, -2), end), NEXT_STEP);
}
