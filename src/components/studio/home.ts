import type { Arrangement } from "../../lib/arrangement.ts";
import type { Design, DesignedPiece } from "../../lib/design/design.ts";
import { placeDesign } from "../../lib/design/place-design.ts";
import { MAX_FLOORS } from "../../lib/fable.ts";
import type { TakenFloor } from "../../lib/fable.ts";
import { floorToArrange } from "../../lib/house/floor-to-arrange.ts";
import { buildHouse, changeRoofs, rearrange } from "../../lib/house/house.ts";
import type { House } from "../../lib/house/house.ts";
import { USUAL_ROOF } from "../../lib/house/roof-plan.ts";
import type { RoofPlan } from "../../lib/house/roof-plan.ts";
import { itemAt } from "../../lib/item-at.ts";
import { isSamePicture } from "../../lib/picture.ts";
import type { Picture } from "../../lib/picture.ts";
import { buildPlan } from "../../lib/plan/build.ts";
import { arrange } from "../../lib/plan/furniture/arrange.ts";
import type { FurnitureEdit } from "../../lib/plan/furniture/arrange.ts";
import type { Plan } from "../../lib/plan/model.ts";
import type { Coat } from "../../lib/plan/paint/coats.ts";
import type { RawPlan } from "../../lib/plan/schema.ts";
import { SAMPLE_FLOORS, SAMPLE_ROOF } from "../../lib/sample-house.ts";

export type HomeFloor = {
  name: string;
  storey: number;
  picture: Picture;
  width: number;
  height: number;
  raw: RawPlan;
  plan: Plan;
  arrangement: Arrangement | null;
  task?: TakenFloor;
};
export type HomeContent = { floors: HomeFloor[]; roof: RoofPlan | null; paint: Coat[] };
type HomeParts = HomeContent & {
  id: string;
  title: string;
  shown: number | null;
};
export type Home = HomeParts & { house: House };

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

const SAMPLE_ID = "sample";
export const SAMPLE_TITLE = "Sample house";

export function isSample({ id }: Home): boolean {
  return id === SAMPLE_ID;
}

export function createSampleHome(): Home {
  const floors = SAMPLE_FLOORS.map((floor) => ({ ...floor, plan: buildPlan(floor.raw), arrangement: null }));
  return makeHome({ id: SAMPLE_ID, title: SAMPLE_TITLE, floors, roof: SAMPLE_ROOF, shown: 1, paint: [] });
}

export function makeHome(parts: HomeParts): Home {
  const floors = parts.floors.toSorted((first, second) => first.storey - second.storey);
  return { ...parts, floors, house: buildHouse(floors, parts.roof) };
}

export function joinFloors(home: Home, building: Pick<Building, "id" | "title" | "roof">, floors: HomeFloor[]): Home {
  const { id, title, roof } = building;
  let joined = home.id === id ? home : null;
  for (const floor of floors) {
    joined = joined ? joinFloor(joined, floor) : makeHome({ id, title, roof, floors: [floor], shown: 0, paint: [] });
  }
  return joined ?? home;
}

function joinFloor(home: Home, floor: HomeFloor): Home {
  const alreadyAt = home.floors.findIndex((one) => isDrawnIn(one, floor.picture));
  return alreadyAt === -1 ? withFloor(home, floor) : { ...home, shown: alreadyAt };
}

export function isDrawnIn(floor: HomeFloor, picture: Picture): boolean {
  return isSamePicture(floor.picture, picture);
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

export function withFloor(home: Home, floor: HomeFloor): Home {
  const { floors, paint } = withoutStorey(home, floor.storey);
  const next = makeHome({ ...home, floors: [...floors, floor], paint });
  return { ...next, shown: next.floors.indexOf(floor) };
}

export function withoutStorey({ floors, paint }: Home, storey: number): Pick<HomeContent, "floors" | "paint"> {
  return {
    floors: floors.filter((floor) => floor.storey !== storey),
    paint: paint.filter((coat) => (coat.storey ?? 0) !== storey),
  };
}

export function withRoof(home: Home, roof: RoofPlan): Home {
  const { shape, pitch, ridge } = home.roof ?? USUAL_ROOF;
  const isSame = roof.shape === shape && roof.pitch === pitch && roof.ridge === ridge;
  return isSame ? home : withContent(home, { ...home, roof });
}

export function withFurniture(home: Home, storey: number, edit: FurnitureEdit): Home {
  const index = home.floors.findIndex((floor) => floor.storey === storey);
  const floor = home.floors[index];
  const level = home.house.levels[index];
  const arranged = level && arrange(floorToArrange(home.house, level), edit);
  if (!floor || !arranged || arranged.refusal || arranged.arrangement === floor.arrangement) {
    return home;
  }
  return withContent(home, {
    ...home,
    floors: home.floors.with(index, { ...floor, arrangement: arranged.arrangement }),
  });
}

export function withDesign(home: Home, { pieces, startOver }: Design): { home: Home; leftOut: DesignedPiece[] } {
  const { arrangements, refused } = placeDesign(home.house, pieces, { startOver, mayNudge: false });
  const floors = home.floors.map((floor) => {
    const arrangement = arrangements.get(floor.storey);
    return arrangement ? { ...floor, arrangement } : floor;
  });
  return { home: withContent(home, { ...home, floors }), leftOut: refused.map(({ piece }) => piece) };
}

export function withContent(home: Home, { floors, roof, paint }: HomeContent): Home {
  if (haveSamePlans(home, { floors })) {
    const house = haveSameFloors(home, { floors }) ? home.house : rearrange(home.house, floors);
    return { ...home, floors, roof, paint, house: roof === home.roof ? house : changeRoofs(house, roof) };
  }
  const next = makeHome({ ...home, floors, roof, paint });
  return { ...next, shown: home.shown === null ? null : findFloorLike(next, shownFloor(home)) };
}

export function haveSameFloors(first: Pick<Home, "floors">, second: Pick<Home, "floors">): boolean {
  return (
    first.floors.length === second.floors.length && first.floors.every((floor, index) => floor === second.floors[index])
  );
}

function haveSamePlans(first: Pick<Home, "floors">, second: Pick<Home, "floors">): boolean {
  return (
    first.floors.length === second.floors.length &&
    first.floors.every(({ plan }, index) => plan === second.floors[index]?.plan)
  );
}

function findFloorLike(home: Home, { storey }: HomeFloor): number {
  const index = home.floors.findIndex((floor) => floor.storey === storey);
  return index === -1 ? groundFloor(home) : index;
}

export function groundFloor({ house }: Home): number {
  return house.levels.indexOf(house.ground);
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
