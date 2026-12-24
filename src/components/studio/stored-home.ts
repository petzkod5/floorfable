import type { Fable, FableHouse } from "../../lib/fable.ts";
import { itemAt } from "../../lib/item-at.ts";
import { buildPlan } from "../../lib/plan/build.ts";
import { requestPicture, requestSavedPicture } from "../fables/fables-api.ts";
import type { StoredHome } from "../fables/fables-api.ts";
import { groundFloor, makeHome } from "./home.ts";
import type { Home, HomeFloor } from "./home.ts";

type SavedFloor = Omit<HomeFloor, "src" | "uploadedPicture" | "plan">;
type LoadOptions = { ownerId: string; signal: AbortSignal; createUrl: (picture: Blob) => string };

export async function toStoredHome(home: Home): Promise<StoredHome> {
  const main = itemAt(home.floors, groundFloor(home));
  const others = home.floors.filter((floor) => floor !== main);
  const pictures = await Promise.all([main, ...others].map(async (floor) => pictureOf(floor)));
  const { raw: plan, arrangement, width, height } = main;
  return {
    title: home.title.trim(),
    plan,
    arrangement,
    width,
    height,
    house: describeHouse(home, main, others),
    pictures,
  };
}

export function canSavePlanAlone(home: Home): boolean {
  const { floors, saved } = home;
  return (
    saved !== null &&
    isOneFloor(home) &&
    isOneFloor(saved) &&
    floors[0]?.uploadedPicture === saved.floors[0]?.uploadedPicture
  );
}

export async function homeFromFable(fable: Fable, { ownerId, signal, createUrl }: LoadOptions): Promise<Home> {
  const { id, title, house } = fable;
  const load = async (floor: SavedFloor, index: number): Promise<HomeFloor> => {
    const uploadedPicture = await requestSavedPicture({ id, ownerId }, index, signal);
    return { ...floor, plan: buildPlan(floor.raw), uploadedPicture, src: createUrl(uploadedPicture) };
  };
  const floors = await Promise.all(savedFloorsOf(fable).map(async (floor, index) => load(floor, index)));
  signal.throwIfAborted();
  const roof = house?.roof ?? null;
  const saved = { id, ownerId, floors, roof };
  const home = makeHome({ id, title, floors, roof, paint: fable.settings.paint, saved, shown: null });
  return { ...home, shown: groundFloor(home) };
}

function isOneFloor({ floors, roof }: Pick<Home, "floors" | "roof">): boolean {
  return floors.length === 1 && roof === null;
}

function describeHouse({ roof }: Home, main: HomeFloor, others: HomeFloor[]): FableHouse {
  return {
    name: main.name,
    storey: main.storey,
    roof,
    otherFloors: others.map(({ name, storey, raw: plan, arrangement, width, height }) => ({
      name,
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
