import { climbsFrom } from "../house/climbs.ts";
import type { House } from "../house/house.ts";
import type { Level } from "../house/level.ts";
import { itemAt } from "../item-at.ts";
import type { Spot } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import { roundSpot } from "./tidy.ts";

export type StairsDescription = { way: "up" | "down"; toFloor: number | null; start: Spot; top: Spot };

export function describeStairs(house: House, level: Level): StairsDescription[] {
  return climbsFrom(house, level).map(({ stair: { ramps }, way, to }) => {
    const [first, last] = [itemAt(ramps, 0).box, itemAt(ramps, -1).box];
    return {
      way,
      toFloor: to?.storey ?? null,
      start: roundSpot(away(first.at, first.along, -first.width / 2)),
      top: roundSpot(away(last.at, last.along, last.width / 2)),
    };
  });
}
