import { itemAt } from "../item-at.ts";
import { cornersOf } from "../plan/box.ts";
import { isInside } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { away, headingOf } from "../plan/path.ts";
import type { House } from "./house.ts";
import type { Level } from "./level.ts";
import type { Standpoint } from "./place-in-room.ts";
import { treadsOf } from "./ramps.ts";
import type { Ramp } from "./ramps.ts";
import { stairwell } from "./stairs.ts";
import type { HouseStair } from "./stairs.ts";

export type Climb = { stair: HouseStair; way: "up" | "down"; treads: Ramp[]; to: Level | null };

const PAST_THE_LAST_STEP = 0.4;
const CUT = 1.3;

export function climbsFrom({ levels, stairs }: House, { base }: Level): Climb[] {
  const levelAt = (height: number): Level | null => levels.find((level) => level.base === height) ?? null;
  const down = stairs.filter(({ top, startsOutside }) => top === base && !startsOutside);
  const up = stairs.filter(({ bottom, top }) => bottom === base && top !== base);
  const below = down.flatMap((stair) => treadsInHole(stair));
  const above = up.flatMap((stair) => treadsUnderCut(stair, below));
  return [
    ...down.map((stair) => ({
      stair,
      way: "down" as const,
      treads: treadsInHole(stair).filter((tread) => !isCovered(tread, above)),
      to: stair.isOpen ? levelAt(stair.bottom) : null,
    })),
    ...up.map((stair) => ({
      stair,
      way: "up" as const,
      treads: treadsUnderCut(stair, below),
      to: stair.isOpen ? levelAt(stair.top) : null,
    })),
  ];
}

export function farEndOf({ stair: { ramps }, way }: Climb): Standpoint {
  const { at, along, width } = itemAt(ramps, way === "up" ? -1 : 0).box;
  const onwards = way === "up" ? along : { x: -along.x, z: -along.z };
  return { at: away(at, onwards, width / 2 + PAST_THE_LAST_STEP), heading: headingOf(onwards) };
}

function treadsInHole(stair: HouseStair): Ramp[] {
  const treads = stair.ramps.flatMap((ramp) => treadsOf(ramp)).toReversed();
  const holes = stairwell(stair);
  const isInHole = (spot: Spot): boolean => holes.some(({ corners }) => isInside(spot, corners));
  return stair.isOpen ? treads.filter(({ box }) => isInHole(box.at)) : treads;
}

function treadsUnderCut({ ramps, bottom }: HouseStair, below: Ramp[]): Ramp[] {
  const treads = ramps.flatMap((ramp) => treadsOf(ramp));
  return treads.filter((tread) => tread.low < bottom + CUT || !isCovered(tread, below));
}

function isCovered({ box }: Ramp, others: Ramp[]): boolean {
  return others.some((other) => isInside(box.at, cornersOf(other.box)));
}
