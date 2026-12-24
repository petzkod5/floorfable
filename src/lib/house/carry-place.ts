import type { Point } from "../plan/path.ts";
import type { House } from "./house.ts";

type Placed = Point & { floor: number };

export function carryPlace<Place extends Placed>(place: Place, from: House, to: House): Place | null {
  const before = from.levels[place.floor];
  const floor = to.levels.findIndex(({ storey }) => storey === before?.storey);
  const after = to.levels[floor];
  if (!before || !after) {
    return null;
  }
  return {
    ...place,
    x: place.x + (after.shift.x - before.shift.x),
    y: place.y + (after.base - before.base),
    z: place.z + (after.shift.z - before.shift.z),
    floor,
  };
}
