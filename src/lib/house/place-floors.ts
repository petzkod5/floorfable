import { itemAt } from "../item-at.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Plan } from "../plan/model.ts";
import { findShift } from "./align.ts";
import { settleShift } from "./settle-shift.ts";

export function placeFloors(plans: Plan[]): Spot[] {
  const known = plans.findIndex(({ place }) => place !== null);
  const anchor = Math.max(known, 0);
  const places = [plans[anchor]?.place ?? { x: 0, z: 0 }];
  for (let index = anchor + 1; index < plans.length; index++) {
    const plan = itemAt(plans, index);
    places.push(plan.place ?? moved(itemAt(places, -1), shiftBetween(itemAt(plans, index - 1), plan), 1));
  }
  for (let index = anchor - 1; index >= 0; index--) {
    const plan = itemAt(plans, index);
    places.unshift(moved(itemAt(places, 0), shiftBetween(plan, itemAt(plans, index + 1)), -1));
  }
  return places;
}

function shiftBetween(lower: Plan, upper: Plan): Spot {
  return settleShift(lower, upper, findShift(lower, upper));
}

function moved({ x, z }: Spot, by: Spot, times: 1 | -1): Spot {
  return { x: x + by.x * times, z: z + by.z * times };
}
