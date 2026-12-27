import { MAX_FLOOR_NAME } from "../../lib/fable.ts";
import type { Fable, FableHouse, WholeFable } from "../../lib/fable.ts";
import { makeHome } from "../../lib/home/home.ts";
import { itemAt } from "../../lib/item-at.ts";
import { buildPlan } from "../../lib/plan/build.ts";
import { groundFloor } from "./home.ts";
import type { Home, HomeFloor } from "./home.ts";
import { titleOf } from "./saving/work.ts";
import type { View } from "./saving/work.ts";

type Drawing = Pick<WholeFable, "plan" | "arrangement" | "picture" | "width" | "height">;

export function toStoredHome(home: Home): Omit<WholeFable, "settings"> {
  const main = itemAt(home.floors, groundFloor(home));
  const others = home.floors.filter((floor) => floor !== main);
  return { title: titleOf(home), ...drawingOf(main), house: describeHouse(home, main, others) };
}

export function homeFromFable({ id, title, house, settings, ...main }: Fable): Home {
  const floors = [
    floorFrom({ name: house?.name ?? title, storey: house?.storey ?? 0 }, main),
    ...(house?.otherFloors ?? []).map(({ name, storey, ...drawing }) => floorFrom({ name, storey }, drawing)),
  ];
  const home = makeHome({ id, title, floors, roof: house?.roof ?? null, paint: settings.paint, shown: null });
  return { ...home, shown: groundFloor(home) };
}

export function viewFromFable({ settings: { units, sun } }: Fable): View {
  return { units, sun: { on: sun.on && sun.settings !== null, settings: sun.settings } };
}

function describeHouse({ roof }: Home, main: HomeFloor, others: HomeFloor[]): FableHouse {
  return { ...labelOf(main), roof, otherFloors: others.map((floor) => ({ ...labelOf(floor), ...drawingOf(floor) })) };
}

function labelOf({ name, storey }: HomeFloor): Pick<HomeFloor, "name" | "storey"> {
  return { name: name.slice(0, MAX_FLOOR_NAME), storey };
}

function drawingOf({ raw: plan, arrangement, picture, width, height }: HomeFloor): Drawing {
  return { plan, arrangement, picture, width, height };
}

function floorFrom(
  label: Pick<HomeFloor, "name" | "storey">,
  { plan: raw, arrangement, picture, width, height }: Drawing,
): HomeFloor {
  return { ...label, raw, plan: buildPlan(raw), arrangement, picture, width, height };
}
