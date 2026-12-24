import type { Arrangement } from "../lib/arrangement.ts";
import { fableHouseSchema } from "../lib/fable.ts";
import type { FableChanges, FableHouse, FloorChanges } from "../lib/fable.ts";
import type { RawPlan } from "../lib/plan/schema.ts";

type StoredFloors = { title: string; house: string | null };
type ChangedFloors = {
  plan?: RawPlan | undefined;
  arrangement?: Arrangement | null | undefined;
  house?: FableHouse | undefined;
};
type Furnished = { plan: RawPlan; arrangement: Arrangement | null };

export function changeFloors(stored: StoredFloors, { roof, floors = [] }: FableChanges): ChangedFloors | null {
  if (roof === undefined && floors.length === 0) {
    return {};
  }
  const house = houseOf(stored);
  const main = floors.find(({ storey }) => storey === house.storey);
  const others = floors.filter((change) => change !== main);
  const isKnown = ({ storey }: FloorChanges): boolean => house.otherFloors.some((floor) => floor.storey === storey);
  if (!others.every((change) => isKnown(change))) {
    return null;
  }
  const isHouseSame = roof === undefined && others.length === 0;
  const changedHouse = {
    ...house,
    roof: roof === undefined ? house.roof : roof,
    otherFloors: house.otherFloors.map((floor) => ({
      ...floor,
      ...changeFloor(
        floor,
        others.find(({ storey }) => storey === floor.storey),
      ),
    })),
  };
  return { plan: main?.plan, arrangement: main?.arrangement, house: isHouseSame ? undefined : changedHouse };
}

function houseOf({ title, house }: StoredFloors): FableHouse {
  return house === null
    ? { name: title, storey: 0, roof: null, otherFloors: [] }
    : fableHouseSchema.parse(JSON.parse(house));
}

function changeFloor({ plan, arrangement }: Furnished, change: FloorChanges | undefined): Furnished {
  return {
    plan: change?.plan ?? plan,
    arrangement: change?.arrangement === undefined ? arrangement : change.arrangement,
  };
}
