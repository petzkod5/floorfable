import { itemAt } from "../item-at.ts";
import { cornersOf, wallBox } from "../plan/box.ts";
import { boundsOf, distance, inFrame } from "../plan/geometry.ts";
import type { Wall } from "../plan/model.ts";
import { away } from "../plan/path.ts";
import { directionFrom } from "./ramps.ts";
import type { Leg } from "./ramps.ts";

const FARTHEST = { before: 0.4, after: 0.1 };
const SHORTEST_FLIGHT = 1;
const THICKEST_WALL = 0.5;

export function stopAtWall({ path, width }: Leg, walls: Wall[]): Leg {
  const [start, end] = [itemAt(path, -2), itemAt(path, -1)];
  const along = directionFrom(start, end);
  const faces = walls.flatMap((wall) => {
    const { left, right, top, bottom } = boundsOf(
      cornersOf(wallBox(wall)).map((corner) => inFrame(corner, end, along)),
    );
    const isAcross = top < 0 && bottom > 0 && right - left < THICKEST_WALL && bottom - top > width / 2;
    return isAcross && left > -FARTHEST.before && left < FARTHEST.after ? [left] : [];
  });
  const by = faces.length > 0 ? Math.min(...faces) : 0;
  return distance(start, end) + by < SHORTEST_FLIGHT
    ? { path, width }
    : { path: [...path.slice(0, -1), away(end, along, by)], width };
}
