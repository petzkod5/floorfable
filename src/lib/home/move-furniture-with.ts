import { isInside } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import { withContent } from "./home.ts";
import type { Home } from "./home.ts";

type Moved = { storey: number; corners: Spot[]; by: Spot };

export function moveFurnitureWith(home: Home, { storey, corners, by }: Moved): Home {
  const { shift } = home.house.levels.find((level) => level.storey === storey) ?? home.house.ground;
  const floors = home.floors.map((floor) => {
    const { arrangement } = floor;
    if (floor.storey !== storey || !arrangement) {
      return floor;
    }
    const pieces = arrangement.pieces.map((piece) =>
      isInside(away(piece.at, shift, 1), corners) ? { ...piece, at: away(piece.at, by, 1) } : piece,
    );
    return { ...floor, arrangement: { ...arrangement, pieces } };
  });
  return withContent(home, { ...home, floors });
}
