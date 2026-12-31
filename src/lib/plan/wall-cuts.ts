import type { Spot } from "./geometry.ts";
import type { Wall } from "./model.ts";
import { distanceAlongWall, distanceToWall } from "./walls.ts";

const ON_THE_FACE = 0.02;
const NEAR_THE_TIP = 0.05;
const APART = 0.02;

export function cutsBeside(wall: Wall, spots: Spot[]): number[] {
  const cuts = spots
    .filter((spot) => distanceToWall(spot, wall) < wall.thickness / 2 + ON_THE_FACE)
    .map((spot) => distanceAlongWall(spot, wall))
    .filter((at) => at > NEAR_THE_TIP && at < wall.length - NEAR_THE_TIP)
    .toSorted((first, second) => first - second);
  return cuts.filter((at, index) => index === 0 || at - (cuts[index - 1] ?? 0) > APART);
}
