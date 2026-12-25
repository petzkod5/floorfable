import { itemAt } from "../item-at.ts";
import type { Point } from "../plan/path.ts";
import { LONGEST_HOP } from "../plan/walk.ts";
import type { House } from "./house.ts";
import { heightAt, stayOrStepAside } from "./stay-or-step-aside.ts";
import { groundsOf, levelOf } from "./walk-house.ts";

type Facing = { heading: number };
export type PlaceInHouse = Point & Facing & { floor: number };
export type PlaceOnStorey = Point & Facing & { storey: number };

const FARTHEST_OUTSIDE = 50;

export function placeOnStorey({ x, y, z, heading, floor }: PlaceInHouse, { levels }: House): PlaceOnStorey {
  const { shift, base, storey } = itemAt(levels, floor);
  const turned = Math.atan2(Math.sin(heading), Math.cos(heading));
  return { x: x - shift.x, y: y - base, z: z - shift.z, heading: turned, storey };
}

export function placeInHouse({ x, y, z, heading, storey }: PlaceOnStorey, house: House): PlaceInHouse | null {
  const floor = house.levels.findIndex((level) => level.storey === storey);
  const level = house.levels[floor];
  if (!level) {
    return null;
  }
  const place = { x: x + level.shift.x, y: y + level.base, z: z + level.shift.z };
  const isNear =
    Math.abs(place.x) < house.width / 2 + FARTHEST_OUTSIDE && Math.abs(place.z) < house.depth / 2 + FARTHEST_OUTSIDE;
  const grounds = groundsOf(house, []);
  const spot = stayOrStepAside(grounds, level, place);
  const canStand = heightAt(grounds, spot, spot.y, LONGEST_HOP) !== null;
  return isNear && canStand && levelOf(house, spot.y, level) === level ? { ...spot, heading, floor } : null;
}
