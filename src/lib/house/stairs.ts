import { itemAt } from "../item-at.ts";
import { cornersOf } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import { clamp, inFrame } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import type { Divider } from "./around-walls.ts";
import { boxBetween, dividersOf, lanesOf } from "./dividers.ts";
import { fitBetweenWalls } from "./fit-stairs.ts";
import { isFloorAt, STOREY_HEIGHT } from "./level.ts";
import type { Hole, Level } from "./level.ts";
import { directionFrom, partOf, rampsAlong } from "./ramps.ts";
import type { Leg, Ramp } from "./ramps.ts";
import { skirtingOf } from "./skirting.ts";
import { stopAtWall } from "./stop-at-wall.ts";

export type HouseStair = {
  dividers: Divider[];
  skirting: Divider[];
  ramps: Ramp[];
  bottom: number;
  top: number;
  isOpen: boolean;
  startsOutside: boolean;
};

const HEADROOM = 2.2;
const GUARD_THICKNESS = { least: 0.08, most: 0.15 };
const NEXT_STEP = 0.3;
const FARTHEST_DOOR = 3;
const SEARCH_STEP = 0.02;
const CLEARANCE = 0.9;

export function placeStair(drawn: Leg, level: Level, above?: Level): HouseStair {
  const bottom = level.base;
  const below = level.placed.walls;
  const over = above?.placed.walls ?? [];
  const top = bottom + STOREY_HEIGHT;
  const leg = stopAtWall(drawn, [...below, ...over]);
  const lobby = level.base < 0 ? outsideLobby(leg, level) : null;
  const walls = lobby ? [] : [...below, ...over];
  const ramps = fitBetweenWalls(rampsAlong(leg, { bottom, top }), walls);
  const canStart = lobby !== null || isFloorAt(level, beyond(leg.path.toReversed()));
  const canArrive = above !== undefined && isFloorAt(above, beyond(leg.path));
  return {
    ramps: lobby ? [lobby, ...ramps] : ramps,
    dividers: dividersOf(ramps, { bottom, top, below: lobby ? [] : below, above: over }),
    skirting: skirtingOf(ramps, walls),
    bottom,
    top,
    isOpen: canStart && canArrive,
    startsOutside: lobby !== null,
  };
}

export function stairwell(stair: HouseStair): Hole[] {
  const boxes = stairOpening(stair);
  const [turn] = lanesOf(stair.ramps);
  return boxes.map((box, index) => ({
    corners: cornersOf(box),
    exit: index === boxes.length - 1 ? 1 : null,
    hasRail: true,
    walledSides: [],
    ...(turn && { guard: clamp(boxBetween(turn).depth, GUARD_THICKNESS.least, GUARD_THICKNESS.most) }),
  }));
}

export function stairOpening({ ramps, top }: HouseStair): Box[] {
  const lowest = top - HEADROOM;
  const turns = lanesOf(ramps);
  const besideTheTop = turns.map((lanes) => {
    const between = boxBetween(lanes);
    const { box } = lanes.lower;
    const { z: aside } = inFrame(box.at, between.at, between.along);
    const beside = { x: -between.along.z * Math.sign(aside), z: between.along.x * Math.sign(aside) };
    return { ...between, at: away(between.at, beside, box.depth / 2), depth: between.depth + box.depth };
  });
  const openRamps = ramps
    .filter((ramp) => ramp.high > lowest && !turns.some(({ lower }) => lower === ramp))
    .map(({ box, low, high }) => partOf(box, high > low ? Math.max(0, (lowest - low) / (high - low)) : 0, 1));
  return [...besideTheTop, ...openRamps];
}

export function cornersOfOpenings(stairs: HouseStair[], base: number): Spot[] {
  return stairs
    .filter(({ isOpen, bottom, top }) => isOpen && (bottom === base || top === base))
    .flatMap((stair) => stairOpening(stair).flatMap((box) => cornersOf(box)));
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
