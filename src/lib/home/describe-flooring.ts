import { hasFloorToLay } from "../house/level.ts";
import type { Level } from "../house/level.ts";
import { floorFor } from "../materials.ts";
import { finishName } from "../plan/flooring/floor-colors.ts";
import { finishAt, floorPlaceOf } from "../plan/flooring/flooring.ts";
import type { Home } from "./home.ts";

export type WithFlooring = { flooring?: string };

export function describeFlooring({ flooring }: Home, { plan, storey }: Level, index: number): WithFlooring {
  const room = plan.rooms[index];
  if (!room || !hasFloorToLay(room)) {
    return {};
  }
  const finish = finishAt(flooring, floorPlaceOf(room, storey));
  return { flooring: finish ? `${finishName(finish)} ${finish.color}` : `usual ${floorFor(room.kind)}` };
}
