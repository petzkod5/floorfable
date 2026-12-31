import { isDeepStrictEqual } from "node:util";

import { fableSettingsSchema } from "../../lib/fable.ts";
import type { FableChanges, FableSettings, WholeFable } from "../../lib/fable.ts";
import type { RoofPlan } from "../../lib/house/roof-plan.ts";
import { isDrawnHere } from "../../lib/picture.ts";
import type { Picture } from "../../lib/picture.ts";
import { currentDatabase } from "../current-database.ts";
import { PARTS_OF_A_FABLE } from "./use.ts";
import type { PartOfAFable, Use } from "./use.ts";

type FableHead = { title: string; settings: FableSettings; roof: RoofPlan | null };
export type Edit = { before: FableHead; changes: FableChanges; hasOtherFloors: boolean };

export function describeNew({ picture, house }: WholeFable, readings: string[], isCopy: boolean): Use {
  const pictures = [picture, ...(house?.otherFloors ?? []).map((floor) => floor.picture)];
  return { name: "fable-saved", from: isCopy ? "duplicate" : sourceOf(pictures), floors: pictures.length, readings };
}

function sourceOf(pictures: Picture[]): "reading" | "sample" | "drawn" {
  if (pictures.some((one) => "builtIn" in one)) {
    return "sample";
  }
  return pictures.every((one) => isDrawnHere(one)) ? "drawn" : "reading";
}

export async function describeEdit(fableId: string, edit: Edit): Promise<Use> {
  return { name: "fable-edited", changed: findChanged(edit), saves: 1, products: await countProducts(fableId) };
}

function findChanged({ before, changes, hasOtherFloors }: Edit): PartOfAFable[] {
  const { title = before.title, roof = before.roof, floors = [] } = changes;
  const earlier = fableSettingsSchema.parse(before.settings);
  const settings = changes.settings ?? earlier;
  const isChanged: Record<PartOfAFable, boolean> = {
    name: title !== before.title,
    floors: hasOtherFloors,
    plan: floors.some(({ plan }) => plan !== undefined),
    furniture: floors.some(({ arrangement }) => arrangement !== undefined),
    roof: !isDeepStrictEqual(roof, before.roof),
    paint: !isDeepStrictEqual(settings.paint, earlier.paint),
    flooring: !isDeepStrictEqual(settings.flooring, earlier.flooring),
    sun: !isDeepStrictEqual(settings.sun, earlier.sun),
    units: settings.units !== earlier.units,
  };
  return PARTS_OF_A_FABLE.filter((part) => isChanged[part]);
}

async function countProducts(fableId: string): Promise<number> {
  const floors = await currentDatabase()
    .selectFrom("fable_floors")
    .select("arrangement")
    .where("fable_id", "=", fableId)
    .execute();
  const pieces = floors.flatMap(({ arrangement }) => arrangement?.pieces ?? []);
  return pieces.filter(({ kind }) => kind === "product").length;
}
