import type { Spot } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import type { Point } from "../plan/path.ts";
import { forward, isClear, LONGEST_HOP } from "../plan/walk.ts";
import type { Level } from "./level.ts";
import { roomAt } from "./room-at.ts";
import { barriersAt, closeShowers, standAt } from "./walk-house.ts";
import type { Grounds } from "./walk-house.ts";

const REACH_STEP = 0.1;
const FARTHEST = 6;
const HEADINGS = 24;

export function stayOrStepAside(grounds: Grounds, level: Level, at: Point): Point {
  if (heightAt(grounds, at, at.y, LONGEST_HOP) !== null) {
    return at;
  }
  const { base } = level;
  const room = roomAt(level, at, null);
  const outsideShowers = closeShowers(grounds);
  const isFree = (spot: Spot): boolean => heightAt(outsideShowers, spot, base) === base;
  const place =
    findAround(at, (spot) => roomAt(level, spot, null) === room && isFree(spot)) ?? findAround(at, isFree) ?? at;
  return { x: place.x, y: base, z: place.z };
}

function findAround(at: Spot, isWanted: (spot: Spot) => boolean): Spot | null {
  for (let reach = REACH_STEP; reach <= FARTHEST; reach += REACH_STEP) {
    const spot = spotsAround(at, reach).find((one) => isWanted(one));
    if (spot) {
      return spot;
    }
  }
  return null;
}

export function heightAt({ house, barriers }: Grounds, spot: Spot, feet: number, leeway = 0): number | null {
  return isClear(spot, barriersAt(barriers, feet), leeway) ? standAt(house, spot, feet) : null;
}

export function spotsAround(at: Spot, reach: number): Spot[] {
  return Array.from({ length: HEADINGS }, (_, turn) => away(at, forward((turn / HEADINGS) * Math.PI * 2), reach));
}
