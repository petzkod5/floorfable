import { isDeepStrictEqual } from "node:util";

import type { FableChanges, FableSettings, WholeFable } from "../../lib/fable.ts";
import type { RoofPlan } from "../../lib/house/roof-plan.ts";
import type { FablePart } from "./events.ts";

type Part = { part: FablePart; isChanged: boolean };
type StoredHead = { title: string; settings: FableSettings; roof: RoofPlan | null };
type StoredFloor = { name: string | null; storey: number; plan: object; arrangement: object | null; picture: object };

export function partsIn({ title, settings, roof, floors = [] }: FableChanges, before: FableSettings): FablePart[] {
  return onlyChanged([
    { part: "name", isChanged: title !== undefined },
    ...compareSettings(before, settings ?? before),
    { part: "roof", isChanged: roof !== undefined },
    { part: "plan", isChanged: floors.some(({ plan }) => plan !== undefined) },
    { part: "furniture", isChanged: floors.some(({ arrangement }) => arrangement !== undefined) },
  ]);
}

export function partsReplaced(before: StoredHead, floorsBefore: StoredFloor[], after: WholeFable): FablePart[] {
  const { house, title, settings } = after;
  const { name = null, storey = 0, otherFloors = [], roof = null } = house ?? {};
  const floors = [{ ...after, name, storey }, ...otherFloors];
  const kept = floors.flatMap((floor) => {
    const old = floorsBefore.find((one) => isSameDrawing(one, floor));
    return old ? [{ old, floor }] : [];
  });
  return onlyChanged([
    { part: "name", isChanged: title !== before.title },
    ...compareSettings(before.settings, settings),
    { part: "roof", isChanged: !isDeepStrictEqual(before.roof, roof) },
    { part: "floors", isChanged: kept.length !== floors.length || kept.length !== floorsBefore.length },
    { part: "plan", isChanged: kept.some(({ old, floor }) => !isDeepStrictEqual(old.plan, floor.plan)) },
    {
      part: "furniture",
      isChanged: kept.some(({ old, floor }) => !isDeepStrictEqual(old.arrangement, floor.arrangement)),
    },
  ]);
}

function compareSettings(before: FableSettings, after: FableSettings): Part[] {
  return (["units", "sun", "paint"] as const).map((part) => ({
    part,
    isChanged: !isDeepStrictEqual(before[part], after[part]),
  }));
}

function isSameDrawing(
  one: StoredFloor,
  { name, storey, picture }: Omit<StoredFloor, "plan" | "arrangement">,
): boolean {
  return one.name === name && one.storey === storey && isDeepStrictEqual(one.picture, picture);
}

function onlyChanged(parts: Part[]): FablePart[] {
  return parts.flatMap(({ part, isChanged }) => (isChanged ? [part] : []));
}
