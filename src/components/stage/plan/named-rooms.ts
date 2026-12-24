import type { Climb } from "../../../lib/house/climbs.ts";
import { isOpenBelow } from "../../../lib/house/level.ts";
import type { Level } from "../../../lib/house/level.ts";
import { wallBox } from "../../../lib/plan/box.ts";
import type { Box } from "../../../lib/plan/box.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { formatArea } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { solidStretches } from "../../../lib/plan/walls.ts";

export type NamedRoom = { name: string; area: string; corners: Spot[] };

export function nameRooms({ placed }: Level, units: Units): NamedRoom[] {
  return placed.rooms
    .filter((room) => !isOpenBelow(room))
    .map(({ name, area, corners }) => ({ name, area: formatArea(area, units), corners }));
}

export function busySpotsIn({ placed }: Level, climbs: Climb[]): Box[] {
  const walls = placed.walls.flatMap((wall) => solidStretches(wall).map((stretch) => wallBox(wall, stretch)));
  return [...walls, ...climbs.flatMap(({ treads }) => treads.map(({ box }) => box))];
}
