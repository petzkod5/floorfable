import type { Home } from "../home/home.ts";
import { hasFloorToLay } from "../house/level.ts";
import { finishAt, floorPlaceOf, haveSameFlooring } from "../plan/flooring/flooring.ts";
import type { LaidFloor } from "../plan/flooring/flooring.ts";
import type { Room } from "../plan/model.ts";
import type { Follow } from "./carry-paint.ts";

export function carryFlooring(
  before: Home,
  after: Home,
  { storey, follow }: { storey: number; follow: Follow },
): LaidFloor[] {
  const { flooring } = before;
  if (!flooring.some((laid) => laid.storey === storey)) {
    return flooring;
  }
  const old = roomsOn(before, storey);
  const carried = roomsOn(after, storey).flatMap((room, index) => {
    const [largest] = old
      .filter((_, from) => follow(from).includes(index))
      .toSorted((first, second) => second.area - first.area);
    const finish = largest && hasFloorToLay(room) ? finishAt(flooring, floorPlaceOf(largest, storey)) : null;
    return finish ? [{ ...floorPlaceOf(room, storey), ...finish }] : [];
  });
  const next = [...flooring.filter((laid) => laid.storey !== storey), ...carried];
  return haveSameFlooring(next, flooring) ? flooring : next;
}

function roomsOn({ floors }: Home, storey: number): Room[] {
  return floors.find((floor) => floor.storey === storey)?.plan.rooms ?? [];
}
