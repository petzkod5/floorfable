import { itemAt } from "../item-at.ts";
import { findRoof } from "../plan/roof.ts";
import { evenWalls } from "./even-walls.ts";
import { findStairs } from "./find-stairs.ts";
import { STOREY_HEIGHT } from "./level.ts";
import type { Level, StoreyPlan } from "./level.ts";
import { movePlan } from "./move-plan.ts";
import { placeFloors } from "./place-floors.ts";

export function stackFloors(storeys: StoreyPlan[]): Level[] {
  const drawn = stack(storeys);
  return evenWalls(drawn, findStairs(drawn));
}

function stack(storeys: StoreyPlan[]): Level[] {
  const groundAt = findGroundIndex(storeys);
  const shifts = placeFloors(storeys.map(({ plan }) => plan));
  const origin = itemAt(shifts, groundAt);
  return storeys.map((storey, index) => {
    const { x, z } = itemAt(shifts, index);
    const shift = { x: x - origin.x, z: z - origin.z };
    const placed = movePlan(storey.plan, shift);
    const base = (index - groundAt) * STOREY_HEIGHT;
    return { ...storey, placed, shift, base, cover: findRoof(placed), holes: [] };
  });
}

export function findGroundIndex(storeys: StoreyPlan[]): number {
  const index = storeys.findIndex(({ storey }) => storey >= 0);
  return index === -1 ? storeys.length - 1 : index;
}
