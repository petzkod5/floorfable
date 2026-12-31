import { MAX_FLOOR_NAME } from "../fable.ts";
import type { Fable, FableHouse, WholeFable } from "../fable.ts";
import { itemAt } from "../item-at.ts";
import { buildPlan } from "../plan/build.ts";
import { titleOf } from "./changes.ts";
import { groundFloor, makeHome } from "./home.ts";
import type { Home, HomeFloor, OpenHome } from "./home.ts";

type Drawing = Pick<WholeFable, "plan" | "arrangement" | "picture" | "width" | "height">;

export function toStoredHome(home: Home): Omit<WholeFable, "settings"> {
  const main = itemAt(home.floors, groundFloor(home));
  const others = home.floors.filter((floor) => floor !== main);
  return { title: titleOf(home), ...drawingOf(main), house: describeHouse(home, main, others) };
}

export function openFable({ id, title, house, settings: { units, sun, paint, flooring }, ...main }: Fable): OpenHome {
  const floors = [
    floorFrom({ name: house?.name ?? title, storey: house?.storey ?? 0 }, main),
    ...(house?.otherFloors ?? []).map(({ name, storey, ...drawing }) => floorFrom({ name, storey }, drawing)),
  ];
  return {
    home: makeHome({ id, title, floors, roof: house?.roof ?? null, paint, flooring }),
    view: { units, sun: { on: sun.on && sun.settings !== null, settings: sun.settings } },
  };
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
