import { makeHome, withContent } from "../home/home.ts";
import type { Home, HomeFloor } from "../home/home.ts";
import { putFloorIn, withoutStorey } from "../home/read-floors.ts";
import type { Level } from "../house/level.ts";
import type { Stair } from "../plan/model.ts";
import { floorFromSketch } from "./new-floor.ts";
import { pinFloors, placeOfGround, redrawFloors, sketchOfLevel } from "./redraw-floors.ts";
import type { Redrawing } from "./redraw-floors.ts";
import type { Sketch } from "./sketch.ts";

type NewFloor = Pick<HomeFloor, "name" | "storey"> & { sketch: Sketch };

export function drawFloorIn(home: Home, { name, storey, sketch }: NewFloor): Home {
  const place = placeOfGround(home);
  const unjoined = withoutStairsTo(home, storey);
  return withContent(home, putFloorIn(unjoined, floorFromSketch(sketch, { name, storey, place })));
}

export function renameFloor(home: Home, storey: number, name: string): Home {
  const floors = home.floors.map((floor) => (floor.storey === storey ? { ...floor, name } : floor));
  return makeHome({ ...home, floors });
}

export function withoutFloor(home: Home, storey: number): Home {
  return withContent(home, withoutStorey(withoutStairsTo(home, storey), storey));
}

function withoutStairsTo(home: Home, storey: number): Home {
  const pinned = withContent(home, { ...home, floors: pinFloors(home) });
  const { levels } = pinned.house;
  const below = levels.findLast((level) => level.storey < storey);
  const above = levels.find((level) => level.storey > storey);
  const isAtEnd = !below || !above;
  const isNew = !levels.some((level) => level.storey === storey);
  return isNew && isAtEnd ? pinned : redrawFloors(pinned, [...withoutWay(below, "up"), ...withoutWay(above, "down")]);
}

function withoutWay(level: Level | undefined, way: Stair["way"]): Redrawing[] {
  if (!level) {
    return [];
  }
  const sketch = sketchOfLevel(level);
  const stairs = sketch.stairs.filter((stair) => stair.way !== way);
  return stairs.length === sketch.stairs.length ? [] : [{ level, sketch: { ...sketch, stairs } }];
}
