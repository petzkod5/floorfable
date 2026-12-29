import { makeHome } from "../lib/home/home.ts";
import type { Home } from "../lib/home/home.ts";
import { buildHouse } from "../lib/house/house.ts";
import type { House } from "../lib/house/house.ts";
import type { Level } from "../lib/house/level.ts";
import { itemAt } from "../lib/item-at.ts";
import { buildPlan } from "../lib/plan/build.ts";
import type { Spot } from "../lib/plan/geometry.ts";
import type { Plan } from "../lib/plan/model.ts";
import { SAMPLE_FLOORS, SAMPLE_ROOF } from "../lib/sample-house.ts";

export function familyHome(): Home {
  const floors = SAMPLE_FLOORS.map((floor) => ({ ...floor, plan: buildPlan(floor.raw), arrangement: null }));
  return makeHome({ id: "family-home", title: "Family home", floors, roof: SAMPLE_ROOF, paint: [], flooring: [] });
}

type Change = (plan: Plan, storey: number) => Plan;

const METERS_PER_FOOT = 0.3048;
const MIDDLE_IN_FEET = { x: 28, z: 14 };

export function sampleHouse(change: Change = (plan) => plan): House {
  const storeys = SAMPLE_FLOORS.map(({ name, storey, raw }) => ({
    name,
    storey,
    plan: change(buildPlan(raw), storey),
  }));
  return buildHouse(storeys, SAMPLE_ROOF);
}

export function levelsOf({ levels }: House): Record<"basement" | "main" | "upstairs", Level> {
  return { basement: itemAt(levels, 0), main: itemAt(levels, 1), upstairs: itemAt(levels, 2) };
}

export function inFeet(x: number, z: number): Spot {
  return { x: (x - MIDDLE_IN_FEET.x) * METERS_PER_FOOT, z: (z - MIDDLE_IN_FEET.z) * METERS_PER_FOOT };
}
