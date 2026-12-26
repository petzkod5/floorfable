import { isDrawnIn, withContent, withoutStorey } from "./home.ts";
import type { Home, HomeFloor } from "./home.ts";

type NewReading = Pick<HomeFloor, "src" | "width" | "height" | "raw" | "plan">;

export function replaceUnlessChanged<Value>(now: Value, before: Value, after: Value): Value {
  return now === before ? after : now;
}

export function putReadingIn(home: Home, picture: Blob, reading: NewReading): Home {
  const floor = home.floors.find((one) => isDrawnIn(one, picture));
  if (!floor) {
    return home;
  }
  const { floors, paint } = withoutStorey(home, floor.storey);
  const { arrangement } = floor;
  return withContent(home, {
    floors: [...floors, { ...floor, ...reading, arrangement }],
    paint,
    roof: home.roof,
  });
}
