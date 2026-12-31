import type { Arrangement } from "../arrangement.ts";
import { COLUMBIA_FLOORS, COLUMBIA_ROOF } from "../columbia/columbia.ts";
import type { FableSettings, TakenFloor } from "../fable.ts";
import { buildHouse, changeRoofs, rearrange } from "../house/house.ts";
import type { House } from "../house/house.ts";
import type { RoofPlan } from "../house/roof-plan.ts";
import { isSamePicture } from "../picture.ts";
import type { Picture } from "../picture.ts";
import { buildPlan } from "../plan/build.ts";
import type { LaidFloor } from "../plan/flooring/flooring.ts";
import type { Plan } from "../plan/model.ts";
import type { Coat } from "../plan/paint/coats.ts";
import type { SavedPlan } from "../plan/saved-plan.ts";

export type HomeFloor = {
  name: string;
  storey: number;
  picture: Picture;
  width: number;
  height: number;
  raw: SavedPlan;
  plan: Plan;
  arrangement: Arrangement | null;
  task?: TakenFloor | undefined;
};
export type HomeContent = { floors: HomeFloor[]; roof: RoofPlan | null; paint: Coat[]; flooring: LaidFloor[] };
type HomeParts = HomeContent & { id: string; title: string };
export type Home = HomeParts & { house: House };
export type View = Omit<FableSettings, "paint" | "flooring">;
export type OpenHome = { home: Home; view: View };

const SAMPLE_ID = "sample";
export const SAMPLE_TITLE = "Sample house";

export function isSample({ id }: Pick<Home, "id">): boolean {
  return id === SAMPLE_ID;
}

export function createSampleHome(): Home {
  const floors = COLUMBIA_FLOORS.map((floor) => ({ ...floor, plan: buildPlan(floor.raw), arrangement: null }));
  return makeHome({ id: SAMPLE_ID, title: SAMPLE_TITLE, floors, roof: COLUMBIA_ROOF, paint: [], flooring: [] });
}

export function makeHome<Parts extends HomeParts>(parts: Parts): Parts & { house: House } {
  const floors = parts.floors.toSorted((first, second) => first.storey - second.storey);
  return { ...parts, floors, house: buildHouse(floors, parts.roof) };
}

export function withContent(home: Home, { floors, roof, paint, flooring }: HomeContent): Home {
  if (!haveSamePlans(home, { floors })) {
    return makeHome({ ...home, floors, roof, paint, flooring });
  }
  const house = haveSameFloors(home, { floors }) ? home.house : rearrange(home.house, floors);
  return {
    ...home,
    floors,
    roof,
    paint,
    flooring,
    house: roof === home.roof ? house : changeRoofs(house, roof),
  };
}

export function groundFloor({ house }: Home): number {
  return house.levels.indexOf(house.ground);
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

export function isDrawnIn(floor: HomeFloor, picture: Picture): boolean {
  return isSamePicture(floor.picture, picture);
}
