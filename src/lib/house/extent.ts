import { boundsOf } from "../plan/geometry.ts";
import type { Bounds } from "../plan/geometry.ts";
import type { Plan } from "../plan/model.ts";

export function extentOf(plans: Plan[]): Bounds {
  return boundsOf(
    plans.flatMap(({ walls, rooms }) => [
      ...walls.flatMap(({ start, end }) => [start, end]),
      ...rooms.flatMap(({ corners }) => corners),
    ]),
  );
}

export function widen({ left, right, top, bottom }: Bounds, by: number): Bounds {
  return { left: left - by, right: right + by, top: top - by, bottom: bottom + by };
}
