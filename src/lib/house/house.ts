import { itemAt } from "../item-at.ts";
import { overlaps } from "../plan/box.ts";
import { boundsOf } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { findRoof } from "../plan/roof.ts";
import { findShift } from "./align.ts";
import { triangulate } from "./cut.ts";
import { joinStairs, pathsUp } from "./join-stairs.ts";
import { isOpenBelow, STOREY_HEIGHT } from "./level.ts";
import type { Hole, Level, StoreyPlan } from "./level.ts";
import { movePlan } from "./move-plan.ts";
import type { RoofPlan } from "./roof-plan.ts";
import type { RoofFaces } from "./roof-shapes.ts";
import { findRoofs } from "./roofs.ts";
import { placeStair, stairwell } from "./stairs.ts";
import type { HouseStair } from "./stairs.ts";
import { findWells, wellHoles } from "./wells.ts";
import type { Well } from "./wells.ts";

type Size = { width: number; depth: number; height: number };
export type House = Size & {
  levels: Level[];
  ground: Level;
  stairs: HouseStair[];
  wells: Well[];
  roofs: RoofFaces;
  warnings: string[];
};

export function buildHouse(storeys: StoreyPlan[], roofPlan: RoofPlan | null = null): House {
  const stacked = stack(storeys.toSorted((first, second) => first.storey - second.storey));
  const stairs = withoutBlockedWells(findStairs(stacked));
  const wells = findWells(stacked, stairs);
  const levels = stacked.map((level, index) => ({
    ...level,
    holes: [
      ...stairs.filter(({ top, isOpen }) => isOpen && top === level.base).flatMap((stair) => stairwell(stair)),
      ...(index > 0 ? findVoids(level) : []),
      ...(level.base === 0 ? wellHoles(wells) : []),
    ],
  }));
  const roofs = findRoofs(levels, roofPlan);
  return {
    levels,
    ground: itemAt(levels, findGroundIndex(levels)),
    stairs,
    wells,
    roofs,
    ...measure(levels, roofs),
    warnings: describeGaps(levels, stairs),
  };
}

function stack(storeys: StoreyPlan[]): Level[] {
  const groundAt = findGroundIndex(storeys);
  const shifts: Spot[] = [{ x: 0, z: 0 }];
  for (const [index, { plan }] of storeys.slice(1).entries()) {
    const below = itemAt(shifts, index);
    const shift = findShift(itemAt(storeys, index).plan, plan);
    shifts.push({ x: below.x + shift.x, z: below.z + shift.z });
  }
  const origin = itemAt(shifts, groundAt);
  return storeys.map((storey, index) => {
    const { x, z } = itemAt(shifts, index);
    const shift = { x: x - origin.x, z: z - origin.z };
    const placed = movePlan(storey.plan, shift);
    const base = index === groundAt ? 0 : (index - groundAt) * STOREY_HEIGHT;
    return { ...storey, placed, shift, base, cover: findRoof(placed), holes: [] };
  });
}

function findGroundIndex(storeys: StoreyPlan[]): number {
  const index = storeys.findIndex(({ storey }) => storey >= 0);
  return index === -1 ? storeys.length - 1 : index;
}

function findStairs(levels: Level[]): HouseStair[] {
  const lowest = itemAt(levels, 0);
  const leadingNowhere = pathsUp(lowest.placed, "down").map((leg) => {
    const below = { ...lowest, base: lowest.base - STOREY_HEIGHT };
    return { ...placeStair(leg, below), top: lowest.base };
  });
  const between = levels.flatMap((level, index) => {
    const above = levels[index + 1];
    const legs = joinStairs(pathsUp(level.placed, "up"), above ? pathsUp(above.placed, "down") : []);
    return legs.map((leg) => ({ ...placeStair(leg, level, above), top: above?.base ?? level.base + STOREY_HEIGHT }));
  });
  return [...leadingNowhere, ...between];
}

function withoutBlockedWells(stairs: HouseStair[]): HouseStair[] {
  const open = stairs.filter(({ isOpen }) => isOpen);
  return stairs.filter((stair) => stair.isOpen || !open.some((other) => arrivesUnder(stair, other)));
}

function arrivesUnder(stair: HouseStair, other: HouseStair): boolean {
  const boxes = other.ramps.map(({ box }) => box);
  return other.top === stair.bottom && stair.ramps.some(({ box }) => boxes.some((well) => overlaps(box, well)));
}

function findVoids({ placed }: Level): Hole[] {
  return placed.rooms
    .filter((room) => isOpenBelow(room))
    .flatMap(({ corners }) => triangulate(corners))
    .map((corners) => ({ corners, exit: null, hasRail: true }));
}

function measure(levels: Level[], { shingles }: RoofFaces): Size {
  const { left, right, top, bottom } = boundsOf(
    levels.flatMap(({ placed }) => placed.walls.flatMap(({ start, end }) => [start, end])),
  );
  return {
    width: Math.max(right, -left) * 2,
    depth: Math.max(bottom, -top) * 2,
    height: Math.max(STOREY_HEIGHT, ...shingles.flat().map(({ y }) => y)),
  };
}

function describeGaps(levels: Level[], stairs: HouseStair[]): string[] {
  return levels.slice(1).flatMap((level, index) => {
    const isJoined = stairs.some(({ top, isOpen }) => isOpen && top === level.base);
    const names = `${itemAt(levels, index).name} and ${level.name}`;
    return isJoined
      ? []
      : [`No stairs were found between ${names}. Use the floor buttons to get from one to the other.`];
  });
}
