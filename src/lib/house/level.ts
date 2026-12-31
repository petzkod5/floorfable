import type { Arrangement } from "../arrangement.ts";
import type { Picture } from "../picture.ts";
import { isInside } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Plan, Room } from "../plan/model.ts";
import { isUnderRoof } from "../plan/roof.ts";
import type { Slab } from "../plan/roof.ts";
import { WALL_HEIGHT } from "../plan/walls.ts";

export type StoreyPlan = {
  name: string;
  storey: number;
  plan: Plan;
  arrangement?: Arrangement | null;
  picture?: Picture;
};
export type Hole = { corners: Spot[]; exit: number | null; hasRail: boolean; walledSides: number[]; guard?: number };
export type LevelShape = { placed: Plan; base: number; cover: Slab[]; holes: Hole[] };
export type Level = StoreyPlan & LevelShape & { shift: Spot };

export const FLOOR_THICKNESS = 0.3;
export const STOREY_HEIGHT = WALL_HEIGHT + FLOOR_THICKNESS;
export const JUST_BELOW_FLOOR = 0.006;
export const GROUND_HEIGHT = -0.03;
const OPEN_BELOW = /\bopen (?:to )?below\b|\bvoid\b/iu;
const COVERED = /\b(?:porch|portico|veranda|lanai|carport|covered)\b/iu;

export function isOpenBelow({ name }: Pick<Room, "name">): boolean {
  return OPEN_BELOW.test(name);
}

export function hasFloorToLay(room: Pick<Room, "name" | "kind">): boolean {
  return room.kind !== "outdoor" && !isOpenBelow(room);
}

export function largestRoom({ placed: { rooms } }: Level): number | null {
  const indoors = rooms.filter((room) => hasFloorToLay(room));
  const toLiveIn = indoors.filter(({ kind }) => kind !== "garage");
  const choices = toLiveIn.length > 0 ? toLiveIn : indoors;
  const [largest] = choices.toSorted((first, second) => second.area - first.area);
  return largest ? rooms.indexOf(largest) : null;
}

export function isCoveredOutside({ kind, name }: Room): boolean {
  return kind === "outdoor" && COVERED.test(name);
}

export function isFloorAt({ base, cover, holes, placed }: LevelShape, spot: Spot): boolean {
  if (holes.some(({ corners }) => isInside(spot, corners))) {
    return false;
  }
  return base === 0 || isUnderRoof(spot, cover) || placed.rooms.some(({ corners }) => isInside(spot, corners));
}
