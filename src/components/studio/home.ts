import type { Arrangement } from "../../lib/arrangement.ts";
import { buildHouse } from "../../lib/house/house.ts";
import type { House } from "../../lib/house/house.ts";
import type { RoofPlan } from "../../lib/house/roof-plan.ts";
import { itemAt } from "../../lib/item-at.ts";
import { buildPlan } from "../../lib/plan/build.ts";
import type { Plan } from "../../lib/plan/model.ts";
import type { Coat } from "../../lib/plan/paint/coats.ts";
import type { RawPlan } from "../../lib/plan/schema.ts";
import { SAMPLE_FLOORS, SAMPLE_ROOF } from "../../lib/sample-house.ts";

export type HomeFloor = {
  name: string;
  storey: number;
  src: string;
  width: number;
  height: number;
  raw: RawPlan;
  plan: Plan;
  arrangement: Arrangement | null;
  uploadedPicture: Blob | null;
};
export type SavedFable = { id: string; ownerId: string };
type HomeParts = {
  id: string;
  title: string;
  floors: HomeFloor[];
  roof: RoofPlan | null;
  shown: number | null;
  paint: Coat[];
  saved: SavedFable | null;
};
export type Home = HomeParts & { house: House };

export type FloorChoice = { name: string; storey: number; picture: Blob; src: string; floor: HomeFloor | null };
export type Building = {
  id: string;
  title: string;
  note: string | null;
  roof: RoofPlan | null;
  floors: FloorChoice[];
};

export function createSampleHome(): Home {
  const floors = SAMPLE_FLOORS.map((floor) => ({
    ...floor,
    plan: buildPlan(floor.raw),
    arrangement: null,
    uploadedPicture: null,
  }));
  return makeHome({ id: "sample", title: "Sample house", floors, roof: SAMPLE_ROOF, shown: 1, paint: [], saved: null });
}

export function makeHome(parts: HomeParts): Home {
  const floors = parts.floors.toSorted((first, second) => first.storey - second.storey);
  return { ...parts, floors, house: buildHouse(floors, parts.roof) };
}

export function joinFloors(home: Home, building: Building, floors: HomeFloor[]): Home {
  const { id, title, roof } = building;
  let joined = home.id === id ? home : null;
  for (const floor of floors) {
    joined = joined
      ? withFloor(joined, floor)
      : makeHome({ id, title, roof, floors: [floor], shown: 0, paint: [], saved: null });
  }
  return joined ?? home;
}

export function rememberFloor(building: Building, floor: HomeFloor): Building {
  const floors = building.floors.map((choice) =>
    choice.picture === floor.uploadedPicture ? { ...choice, floor } : choice,
  );
  return { ...building, floors };
}

export function withFloor(home: Home, floor: HomeFloor): Home {
  const others = home.floors.filter(({ storey }) => storey !== floor.storey);
  const replacesOnlyFloor = others.length === 0 && home.floors[0]?.uploadedPicture !== floor.uploadedPicture;
  const next = makeHome({
    ...home,
    floors: [...others, floor],
    paint: home.floors.includes(floor) ? home.paint : home.paint.filter(({ storey = 0 }) => storey !== floor.storey),
    saved: replacesOnlyFloor ? null : home.saved,
  });
  return { ...next, shown: next.floors.indexOf(floor) };
}

export function groundFloor({ house }: Home): number {
  return house.levels.indexOf(house.ground);
}

export function shownFloor(home: Home): HomeFloor {
  return itemAt(home.floors, home.shown ?? groundFloor(home));
}

export function storeysToRead(building: Building, home: Home): FloorChoice[] {
  const chosen = home.id === building.id ? home.floors : [];
  const choices = new Map<number, FloorChoice>();
  for (const choice of building.floors) {
    const isChosen = chosen.some(({ src }) => src === choice.floor?.src);
    if (isChosen || !choices.has(choice.storey)) {
      choices.set(choice.storey, choice);
    }
  }
  return [...choices.values()];
}
