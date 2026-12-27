import type { Arrangement } from "../../lib/arrangement.ts";
import { carryOnPicture } from "../../lib/house/carry-place.ts";
import type { Picture } from "../../lib/picture.ts";
import { isDrawnIn, withContent, withoutStorey } from "./home.ts";
import type { Home, HomeFloor } from "./home.ts";

export function replaceUnlessChanged<Value>(now: Value, before: Value, after: Value): Value {
  return now === before ? after : now;
}

export function putReadingIn(home: Home, picture: Picture, reading: HomeFloor): Home {
  const floor = home.floors.find((one) => isDrawnIn(one, picture));
  if (!floor) {
    return home;
  }
  const { floors, paint } = withoutStorey(home, floor.storey);
  const { name, storey } = floor;
  const arrangement = carryFurniture(floor, reading);
  return withContent(home, { floors: [...floors, { ...reading, name, storey, arrangement }], paint, roof: home.roof });
}

function carryFurniture(floor: HomeFloor, reading: HomeFloor): Arrangement | null {
  const { arrangement } = floor;
  return (
    arrangement && {
      ...arrangement,
      pieces: arrangement.pieces.map((piece) => ({ ...piece, at: carryOnPicture(piece.at, floor, reading) })),
    }
  );
}
