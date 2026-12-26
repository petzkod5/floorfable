import { isSamePicture } from "../picture.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Plan } from "../plan/model.ts";
import type { Point } from "../plan/path.ts";
import type { House } from "./house.ts";
import type { Level } from "./level.ts";

type Placed = Point & { floor: number };

const NOT_MOVED: Spot = { x: 0, z: 0 };

export function carryPlace<Place extends Placed>(place: Place, from: House, to: House): Place | null {
  const before = from.levels[place.floor];
  const floor = to.levels.findIndex(({ storey }) => storey === before?.storey);
  const after = to.levels[floor];
  return before && after ? { ...carryPoint(place, before, after), floor } : null;
}

export function carryPoint<Place extends Point>(place: Place, before: Level, after: Level): Place {
  const onPlan = { x: place.x - before.shift.x, z: place.z - before.shift.z };
  const redrawn = areOnePicture(before, after) ? moveOnPicture(onPlan, before.plan, after.plan) : NOT_MOVED;
  return {
    ...place,
    x: place.x + (after.shift.x - before.shift.x) + redrawn.x,
    y: place.y + (after.base - before.base),
    z: place.z + (after.shift.z - before.shift.z) + redrawn.z,
  };
}

function areOnePicture({ picture: before }: Level, { picture: after }: Level): boolean {
  return before !== undefined && after !== undefined && isSamePicture(before, after);
}

function moveOnPicture({ x, z }: Spot, before: Plan, after: Plan): Spot {
  const growth = after.scale.metersPerPixel / before.scale.metersPerPixel;
  const { metersPerPixel } = after.scale;
  return {
    x: x * (growth - 1) + (before.center.x - after.center.x) * metersPerPixel,
    z: z * (growth - 1) + (before.center.y - after.center.y) * metersPerPixel,
  };
}
