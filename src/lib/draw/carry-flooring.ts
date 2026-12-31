import type { Home } from "../home/home.ts";
import { hasFloorToLay } from "../house/level.ts";
import { areasIn, finishAt, floorPlaceOf, haveSameFlooring, roomFloorsIn } from "../plan/flooring/flooring.ts";
import type { FloorArea, LaidFloor } from "../plan/flooring/flooring.ts";
import { distance } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Room } from "../plan/model.ts";
import type { Follow } from "./carry-paint.ts";
import { shiftBy } from "./free-place.ts";
import { roomsUnder } from "./rooms-under.ts";

type Rooms = Record<"old" | "next", Room[]>;

const SAME_SHAPE = 0.01;
const STILL = 0.001;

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
  const next = roomsOn(after, storey);
  const carried = next.flatMap((room, index) => {
    const [largest] = old
      .filter((_, from) => follow(from).includes(index))
      .toSorted((first, second) => second.area - first.area);
    const finish = largest && hasFloorToLay(room) ? finishAt(flooring, floorPlaceOf(largest, storey)) : null;
    return finish ? [{ ...floorPlaceOf(room, storey), ...finish }] : [];
  });
  const others = roomFloorsIn(flooring).filter((laid) => laid.storey !== storey);
  const areas = areasIn(flooring).flatMap((area) =>
    area.storey === storey ? carryArea(area, { old, next }, follow) : [area],
  );
  const all = [...others, ...carried, ...areas];
  return haveSameFlooring(all, flooring) ? flooring : all;
}

function carryArea(area: FloorArea, { old, next }: Rooms, follow: Follow): FloorArea[] {
  const [index, ...others] = roomsUnder(area.corners, old);
  const room = old[index ?? -1];
  if (index === undefined || !room || others.length > 0) {
    return [area];
  }
  const heirs = follow(index).flatMap((heir) => next[heir] ?? []);
  if (!heirs.some((heir) => hasFloorToLay(heir))) {
    return [];
  }
  const [heir] = heirs;
  const by = heir && heirs.length === 1 ? shiftBetween(room, heir) : null;
  return [by ? { ...area, corners: shiftBy(area.corners, by) } : area];
}

function shiftBetween({ corners: before }: Room, { corners: after }: Room): Spot | null {
  const [from, to] = [before[0], after[0]];
  if (!from || !to || before.length !== after.length) {
    return null;
  }
  const by = { x: to.x - from.x, z: to.z - from.z };
  const isWhole = shiftBy(before, by).every((corner, index) => distance(corner, after[index] ?? from) < SAME_SHAPE);
  return isWhole && Math.hypot(by.x, by.z) > STILL ? by : null;
}

function roomsOn({ floors }: Home, storey: number): Room[] {
  return floors.find((floor) => floor.storey === storey)?.plan.rooms ?? [];
}
