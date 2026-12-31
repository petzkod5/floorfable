import type { Level } from "../../../lib/house/level.ts";
import { isInside } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";

export type Laying = { onLay: (room: number) => void };

export function roomToLay({ placed: { rooms } }: Level, spot: Spot): number | null {
  const [smallest] = rooms
    .filter(({ corners }) => isInside(spot, corners))
    .toSorted((first, second) => first.area - second.area);
  return smallest ? rooms.indexOf(smallest) : null;
}
