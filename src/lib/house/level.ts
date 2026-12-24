import type { Arrangement } from "../arrangement.ts";
import { isInside } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Plan, Room } from "../plan/model.ts";
import { isUnderRoof } from "../plan/roof.ts";
import type { Slab } from "../plan/roof.ts";
import { WALL_HEIGHT } from "../plan/walls.ts";

export type StoreyPlan = { name: string; storey: number; plan: Plan; arrangement?: Arrangement | null };
export type Hole = { corners: Spot[]; exit: number | null; hasRail: boolean };
export type Level = StoreyPlan & { placed: Plan; shift: Spot; base: number; cover: Slab[]; holes: Hole[] };

export const FLOOR_THICKNESS = 0.3;
export const STOREY_HEIGHT = WALL_HEIGHT + FLOOR_THICKNESS;
const OPEN_BELOW = /\bopen (?:to )?below\b|\bvoid\b/iu;
const COVERED = /\b(?:porch|portico|veranda|lanai|carport|covered)\b/iu;

export function isOpenBelow({ name }: Room): boolean {
  return OPEN_BELOW.test(name);
}

export function isCoveredOutside({ kind, name }: Room): boolean {
  return kind === "outdoor" && COVERED.test(name);
}

export function isFloorAt({ base, cover, holes, placed }: Level, spot: Spot): boolean {
  if (holes.some(({ corners }) => isInside(spot, corners))) {
    return false;
  }
  return base === 0 || isUnderRoof(spot, cover) || placed.rooms.some(({ corners }) => isInside(spot, corners));
}
