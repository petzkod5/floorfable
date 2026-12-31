import { isInside } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import { withContent } from "./home.ts";
import type { Home } from "./home.ts";

export function withoutFurnitureIn(home: Home, storey: number, rooms: { corners: Spot[] }[]): Home {
  const { shift } = home.house.levels.find((level) => level.storey === storey) ?? home.house.ground;
  const isGone = (at: Spot): boolean => rooms.some(({ corners }) => isInside(away(at, shift, 1), corners));
  const floors = home.floors.map((floor) =>
    floor.storey === storey && floor.arrangement
      ? {
          ...floor,
          arrangement: {
            ...floor.arrangement,
            pieces: floor.arrangement.pieces.filter(({ at }) => !isGone(at)),
          },
        }
      : floor,
  );
  return withContent(home, { ...home, floors });
}
