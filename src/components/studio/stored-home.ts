import { MAX_FLOOR_NAME } from "../../lib/fable.ts";
import type { Fable, FableHouse } from "../../lib/fable.ts";
import { itemAt } from "../../lib/item-at.ts";
import { buildPlan } from "../../lib/plan/build.ts";
import { requestFable, requestPicture, requestSavedPicture } from "../fables/fables-api.ts";
import type { StoredHome } from "../fables/fables-api.ts";
import { groundFloor, makeHome } from "./home.ts";
import type { Home, HomeFloor } from "./home.ts";
import { titleOf } from "./saving/work.ts";
import type { View } from "./saving/work.ts";

type SavedFloor = Omit<HomeFloor, "src" | "uploadedPicture" | "plan">;
export type LoadedFable = { fable: Fable; pictures: Blob[] };

export async function toStoredHome(home: Home): Promise<StoredHome> {
  const main = itemAt(home.floors, groundFloor(home));
  const others = home.floors.filter((floor) => floor !== main);
  const pictures = await Promise.all([main, ...others].map(async (floor) => pictureOf(floor)));
  const { raw: plan, arrangement, width, height } = main;
  return {
    title: titleOf(home),
    plan,
    arrangement,
    width,
    height,
    house: describeHouse(home, main, others),
    pictures,
  };
}

export async function loadFable(id: string, ownerId: string, signal: AbortSignal): Promise<LoadedFable> {
  const fable = await requestFable({ id, ownerId }, signal);
  const pictures = await Promise.all(
    savedFloorsOf(fable).map(async (_, floor) => requestSavedPicture({ id, ownerId }, floor, signal)),
  );
  signal.throwIfAborted();
  return { fable, pictures };
}

export function homeFromFable({ fable, pictures }: LoadedFable, createUrl: (picture: Blob) => string): Home {
  const { id, title, house, settings } = fable;
  const floors = savedFloorsOf(fable).map((floor, index): HomeFloor => {
    const uploadedPicture = itemAt(pictures, index);
    return { ...floor, plan: buildPlan(floor.raw), uploadedPicture, src: createUrl(uploadedPicture) };
  });
  const home = makeHome({ id, title, floors, roof: house?.roof ?? null, paint: settings.paint, shown: null });
  return { ...home, shown: groundFloor(home) };
}

export function viewFromFable({ settings: { units, sun } }: Fable): View {
  return { units, sun: { on: sun.on && sun.settings !== null, settings: sun.settings } };
}

function describeHouse({ roof }: Home, main: HomeFloor, others: HomeFloor[]): FableHouse {
  return {
    name: main.name.slice(0, MAX_FLOOR_NAME),
    storey: main.storey,
    roof,
    otherFloors: others.map(({ name, storey, raw: plan, arrangement, width, height }) => ({
      name: name.slice(0, MAX_FLOOR_NAME),
      storey,
      plan,
      arrangement,
      width,
      height,
    })),
  };
}

function savedFloorsOf({ title, plan, arrangement, width, height, house }: Fable): SavedFloor[] {
  const main = { name: house?.name ?? title, storey: house?.storey ?? 0, raw: plan, arrangement, width, height };
  const others = house?.otherFloors ?? [];
  return [main, ...others.map(({ plan: raw, ...floor }) => ({ ...floor, raw }))];
}

async function pictureOf({ uploadedPicture, src }: HomeFloor): Promise<Blob> {
  return uploadedPicture ?? requestPicture(src);
}
