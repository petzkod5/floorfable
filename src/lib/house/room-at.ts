import { isInside } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { isUnderRoof } from "../plan/roof.ts";
import { isOpenBelow } from "./level.ts";
import type { Level } from "./level.ts";

export function roomAt({ placed, cover }: Level, spot: Spot, before: number | null): number | null {
  const room = placed.rooms.findIndex((candidate) => !isOpenBelow(candidate) && isInside(spot, candidate.corners));
  if (room !== -1) {
    return room;
  }
  return isUnderRoof(spot, cover) ? before : null;
}
