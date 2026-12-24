import type { Spot } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import type { Point } from "../plan/path.ts";
import { forward, isClear, LONGEST_HOP } from "../plan/walk.ts";
import type { Level } from "./level.ts";
import { barriersAt, standAt } from "./walk-house.ts";
import type { Grounds } from "./walk-house.ts";

const REACH_STEP = 0.1;
const FARTHEST = 6;
const HEADINGS = 24;

export function stayOrStepAside(grounds: Grounds, { base }: Level, at: Point): Point {
  if (heightAt(grounds, at, at.y, LONGEST_HOP) !== null) {
    return at;
  }
  for (let reach = REACH_STEP; reach <= FARTHEST; reach += REACH_STEP) {
    const spot = spotsAround(at, reach).find((one) => heightAt(grounds, one, base) === base);
    if (spot) {
      return { ...spot, y: base };
    }
  }
  return { ...at, y: base };
}

export function heightAt({ house, barriers }: Grounds, spot: Spot, feet: number, leeway = 0): number | null {
  return isClear(spot, barriersAt(barriers, feet), leeway) ? standAt(house, spot, feet) : null;
}

export function spotsAround(at: Spot, reach: number): Spot[] {
  return Array.from({ length: HEADINGS }, (_, turn) => away(at, forward((turn / HEADINGS) * Math.PI * 2), reach));
}
