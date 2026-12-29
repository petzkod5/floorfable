import { MAX_FLOORS } from "../../lib/fable.ts";
import type { TakenFloor } from "../../lib/fable.ts";
import {
  createSampleHome as createSample,
  groundFloor,
  isDrawnIn,
  makeHome,
  withContent,
} from "../../lib/home/home.ts";
import type { Home as SavedHome, HomeContent, HomeFloor } from "../../lib/home/home.ts";
import { addFloors } from "../../lib/home/read-floors.ts";
import type { Level } from "../../lib/house/level.ts";
import type { RoofPlan } from "../../lib/house/roof-plan.ts";
import { itemAt } from "../../lib/item-at.ts";
import type { Picture } from "../../lib/picture.ts";

export { groundFloor, isDrawnIn, isSample, SAMPLE_TITLE } from "../../lib/home/home.ts";
export type { HomeFloor } from "../../lib/home/home.ts";
export type Home = SavedHome & { shown: number | null };

export type FloorChoice = {
  name: string;
  storey: number;
  picture: Blob;
  src: string;
  floor: HomeFloor | null;
  task?: TakenFloor;
};
export type Building = {
  id: string;
  fableId: string;
  title: string;
  note: string | null;
  roof: RoofPlan | null;
  floors: FloorChoice[];
};

export function createSampleHome(): Home {
  return { ...createSample(), shown: 1 };
}

export function levelOnShow({ house, shown }: Home): Level | null {
  return shown === null ? null : (house.levels[shown] ?? null);
}

export function joinFloors(
  home: Home,
  { id, title, roof }: Pick<Building, "id" | "title" | "roof">,
  floors: HomeFloor[],
): Home {
  const next =
    home.id === id
      ? putContentIn(home, addFloors(home, floors))
      : makeHome({ id, title, shown: 0, ...addFloors({ floors: [], roof, paint: [], flooring: [] }, floors) });
  return { ...next, shown: findFloorDrawnIn(next, floors.at(-1)?.picture) ?? next.shown };
}

export function findFloorDrawnIn({ floors }: Home, picture: Picture | undefined): number | null {
  const index = picture ? floors.findIndex((floor) => isDrawnIn(floor, picture)) : -1;
  return index === -1 ? null : index;
}

export function isAmong(floors: HomeFloor[], { floor: read }: FloorChoice): boolean {
  return read !== null && floors.some((floor) => isDrawnIn(floor, read.picture));
}

export function rememberReading(building: Building, picture: Blob, floor: HomeFloor): Building {
  const choices = building.floors.map((choice) => (choice.picture === picture ? { ...choice, floor } : choice));
  return { ...building, floors: choices };
}

export function rememberFloors(building: Building, floors: HomeFloor[]): Building {
  const choices = building.floors.map((choice) => {
    const { floor: read } = choice;
    return { ...choice, floor: read && (floors.find((floor) => isDrawnIn(floor, read.picture)) ?? read) };
  });
  return { ...building, floors: choices };
}

export function noteTasks(building: Building, reading: string, pictures: Blob[]): Building {
  const choices = building.floors.map((choice) => {
    const position = pictures.indexOf(choice.picture);
    return position === -1 ? choice : { ...choice, task: { reading, position } };
  });
  return { ...building, floors: choices };
}

export function rememberTasks(building: Building, floors: HomeFloor[]): Building {
  const choices = building.floors.map((choice) => {
    const floor = floors.find(({ task }) => isSameTask(task, choice.task));
    return floor ? { ...choice, floor } : choice;
  });
  return { ...building, floors: choices };
}

export function isSameTask(first: TakenFloor | undefined, second: TakenFloor | undefined): boolean {
  return first !== undefined && first.reading === second?.reading && first.position === second.position;
}

export function putContentIn(home: Home, content: HomeContent): Home {
  return keepShown(home, withContent(home, content));
}

export function keepShown(before: Home, after: SavedHome): Home {
  return { ...after, shown: before.shown === null ? null : findFloorLike(after, shownFloor(before)) };
}

function findFloorLike(home: SavedHome, { storey }: HomeFloor): number {
  const index = home.floors.findIndex((floor) => floor.storey === storey);
  return index === -1 ? groundFloor(home) : index;
}

export function shownFloor(home: Home): HomeFloor {
  return itemAt(home.floors, home.shown ?? groundFloor(home));
}

export function hasRoomForFloor(home: Home, building: Building, storey: number): boolean {
  const floors = home.id === building.id ? home.floors : [];
  return floors.length < MAX_FLOORS || floors.some((floor) => floor.storey === storey);
}

export function floorsToAdd(building: Building, home: Home): FloorChoice[] {
  const chosen = home.id === building.id ? home.floors : [];
  return storeysToRead(building, home).filter(
    (choice) => hasRoomForFloor(home, building, choice.storey) && !isAmong(chosen, choice),
  );
}

export function storeysToRead(building: Building, home: Home): FloorChoice[] {
  const chosen = home.id === building.id ? home.floors : [];
  const choices = new Map<number, FloorChoice>();
  for (const choice of building.floors) {
    if (isAmong(chosen, choice) || !choices.has(choice.storey)) {
      choices.set(choice.storey, choice);
    }
  }
  return [...choices.values()];
}
