import { findTightSpots } from "../plan/furniture/tight-spots.ts";
import { isInside } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Room } from "../plan/model.ts";
import { away } from "../plan/path.ts";
import { barrierBox, findLongestView, forward, isClear, mostOpenSpot } from "../plan/walk.ts";
import type { IsWanted } from "../plan/walk.ts";
import type { Level } from "./level.ts";
import { barriersAt, closeShowers, standAt } from "./walk-house.ts";
import type { Grounds } from "./walk-house.ts";

export type Standpoint = { at: Spot; heading: number };

const STEP_BACK = 0.05;
const FARTHEST_BACK = 2;

export function placeInRoom(grounds: Grounds, { base, placed }: Level, { corners }: Room): Standpoint | null {
  const { house, barriers } = closeShowers(grounds);
  const inTheWay = barriersAt(barriers, base);
  const isInRoom = (spot: Spot): boolean => isInside(spot, corners);
  const canStand = (spot: Spot): boolean =>
    isInRoom(spot) && isClear(spot, inTheWay) && standAt(house, spot, base) === base;
  const boxes = inTheWay.map((barrier) => barrierBox(barrier));
  const middle =
    mostOpenSpot(corners, placed, inTheWay, canStand) ?? findTightSpots(corners, boxes).find((spot) => canStand(spot));
  if (!middle) {
    return null;
  }
  const heading = findLongestView(middle, inTheWay, isInRoom);
  return { at: standBack(middle, forward(heading), canStand), heading };
}

function standBack(from: Spot, ahead: Spot, canStand: IsWanted): Spot {
  let at = from;
  for (let reach = STEP_BACK; reach <= FARTHEST_BACK; reach += STEP_BACK) {
    const next = away(from, ahead, -reach);
    if (!canStand(next)) {
      return at;
    }
    at = next;
  }
  return at;
}
