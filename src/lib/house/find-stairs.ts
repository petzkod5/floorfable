import { itemAt } from "../item-at.ts";
import { overlaps } from "../plan/box.ts";
import { joinStairs, pathsUp } from "./join-stairs.ts";
import { STOREY_HEIGHT } from "./level.ts";
import type { Level } from "./level.ts";
import { lineUpLandings } from "./line-up-landings.ts";
import type { Leg } from "./ramps.ts";
import { placeStair } from "./stairs.ts";
import type { HouseStair } from "./stairs.ts";

export function findStairs(levels: Level[]): HouseStair[] {
  const lowest = itemAt(levels, 0);
  const leadingNowhere = pathsUp(lowest.placed, "down").map((leg) => {
    const below = { ...lowest, base: lowest.base - STOREY_HEIGHT };
    return { ...placeStair(leg, below), top: lowest.base };
  });
  let legsBelow: Leg[] = [];
  const between = levels.flatMap((level, index) => {
    const above = levels[index + 1];
    const joined = joinStairs(pathsUp(level.placed, "up"), above ? pathsUp(above.placed, "down") : []);
    const legs = lineUpLandings(joined, legsBelow);
    legsBelow = legs;
    return legs.map((leg) => ({ ...placeStair(leg, level, above), top: above?.base ?? level.base + STOREY_HEIGHT }));
  });
  return withoutBlockedWells([...leadingNowhere, ...between]);
}

function withoutBlockedWells(stairs: HouseStair[]): HouseStair[] {
  const open = stairs.filter(({ isOpen }) => isOpen);
  return stairs.filter((stair) => stair.isOpen || !open.some((other) => arrivesUnder(stair, other)));
}

function arrivesUnder(stair: HouseStair, other: HouseStair): boolean {
  const boxes = other.ramps.map(({ box }) => box);
  return other.top === stair.bottom && stair.ramps.some(({ box }) => boxes.some((well) => overlaps(box, well)));
}
