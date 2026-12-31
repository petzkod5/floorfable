import type { Opening, Wall } from "../plan/model.ts";
import { directionOf, DOOR_TOP, heightsOf, pointOnWall, WALL_HEIGHT, WINDOW_SILL } from "../plan/walls.ts";
import { clearWays } from "./clear-ways.ts";
import { withWalls } from "./even-walls.ts";
import type { Level } from "./level.ts";
import { heightOn, isLanding } from "./ramps.ts";
import type { Ramp } from "./ramps.ts";
import type { HouseStair } from "./stairs.ts";
import { hasRoomAbove, reachUp } from "./windows-from-below.ts";

type Around = { ramps: Ramp[]; base: number; above: Wall[] };

const ABOVE_STEPS = 0.25;
const BELOW_CEILING = 0.1;
const HIGHEST_TOP = WALL_HEIGHT - BELOW_CEILING;
const LOWEST_WINDOW = 0.4;
const IN_FRONT = 0.1;
const LOOK_EVERY = 0.1;

export function letStairsThrough(levels: Level[], stairs: HouseStair[]): Level[] {
  const ramps = stairs.filter(({ isOpen }) => isOpen).flatMap((stair) => stair.ramps);
  const clear = levels.map((level) => clearWays(level, stairs));
  const raisedLevels = clear.map((level) => {
    const above = clear.find(({ storey }) => storey === level.storey + 1)?.placed.walls ?? [];
    return raiseWindows(level, { ramps, base: level.base, above });
  });
  return reachUp(raisedLevels);
}

function raiseWindows(level: Level, around: Around): Level {
  const walls = level.placed.walls.map((wall) => {
    const openings = wall.openings.map((opening) =>
      opening.kind === "window" ? raised(wall, opening, around) : opening,
    );
    return openings.some((opening, index) => opening !== wall.openings[index]) ? { ...wall, openings } : wall;
  });
  return withWalls(level, walls);
}

function raised(wall: Wall, opening: Opening, { ramps, base, above }: Around): Opening {
  const { bottom, top } = heightsOf(opening);
  const highestOf = (some: Ramp[]): number =>
    Math.max(
      ...stepsBefore(wall, opening, some)
        .map((height) => height - base)
        .filter((height) => height > 0 && height < top),
    );
  const lowestSill = highestOf(ramps) + ABOVE_STEPS;
  const landing = highestOf(ramps.filter((ramp) => isLanding(ramp)));
  const overLanding = { ...opening, raised: { bottom: landing + WINDOW_SILL, top: landing + DOOR_TOP } };
  const fits = overLanding.raised.top <= HIGHEST_TOP || hasRoomAbove(wall, overLanding, above);
  if (landing > 0 && landing + WINDOW_SILL >= lowestSill && fits) {
    return overLanding;
  }
  return lowestSill > bottom && HIGHEST_TOP - lowestSill >= LOWEST_WINDOW
    ? { ...opening, raised: { bottom: lowestSill, top: HIGHEST_TOP } }
    : opening;
}

function stepsBefore(wall: Wall, { from, to }: Opening, ramps: Ramp[]): number[] {
  const looks = Math.ceil((to - from) / LOOK_EVERY);
  const along = directionOf(wall);
  const reach = wall.thickness / 2 + IN_FRONT;
  return Array.from({ length: looks + 1 }, (_, look) => pointOnWall(wall, from + ((to - from) * look) / looks))
    .flatMap((spot) => [
      { x: spot.x - along.z * reach, z: spot.z + along.x * reach },
      { x: spot.x + along.z * reach, z: spot.z - along.x * reach },
    ])
    .flatMap((spot) => ramps.map((ramp) => heightOn(ramp, spot)))
    .filter((height) => height !== null);
}
