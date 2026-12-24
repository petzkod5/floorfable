import { isOpenBelow } from "../../lib/house/level.ts";
import type { Plan } from "../../lib/plan/model.ts";
import { formatArea, formatLength } from "../../lib/plan/units.ts";
import type { Units } from "../../lib/plan/units.ts";
import type { Home } from "./home.ts";

export function describeHomeSize({ floors, house }: Home, units: Units): string {
  const area = floors.reduce((sum, { plan }) => sum + indoorArea(plan), 0);
  const where = floors.length > 1 ? `on ${floors.length} floors` : "indoors";
  return `${formatArea(area, units)} ${where}, ${describeFloorSize(house.ground.plan, units)}`;
}

export function describeFloorSize({ width, depth, scale }: Plan, units: Units): string {
  const size = `${formatLength(width, units)} by ${formatLength(depth, units)}`;
  return scale.source === "estimated" ? `${size}, estimated` : size;
}

export function indoorArea({ rooms }: Plan): number {
  return rooms
    .filter((room) => room.kind !== "outdoor" && room.kind !== "garage" && !isOpenBelow(room))
    .reduce((sum, { area }) => sum + area, 0);
}
