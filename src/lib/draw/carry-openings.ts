import { clamp, edgesOf, middleOf } from "../plan/geometry.ts";
import type { Segment } from "../plan/geometry.ts";
import { whereItMeets } from "./place-in-wall.ts";
import type { DrawnOpening, DrawnRoom, DrawnWall, Sketch } from "./sketch.ts";
import { alongLine, areParallel, besideLine, lengthOf, partOfLine, shadowOn } from "./spans.ts";
import { isOnEdge } from "./walls-around.ts";
import type { NextRoom } from "./walls-around.ts";

type Redrawn = { before: DrawnRoom; after: DrawnRoom };
export type Carried = { openings: DrawnOpening[]; lost: number };

const IN_WALL = 0.3;
const FROM_CORNER = 0.1;
const SPARE = 0.05;

export function carryOpenings(
  { openings, rooms, walls: before }: Sketch,
  walls: DrawnWall[],
  next: NextRoom[],
): Carried {
  const redrawn = next.flatMap(({ from, room }) => {
    const known = rooms[from ?? -1];
    return known && known !== room ? [{ before: known, after: room }] : [];
  });
  const staying = openings.filter(
    (opening) => isInWall(opening, walls) && (isClear(opening, walls) || !isClear(opening, before)),
  );
  const carried = [...staying];
  for (const opening of openings.filter((one) => !staying.includes(one))) {
    const moved = findNewPlace(opening, redrawn);
    if (moved && isInWall(moved, walls) && !carried.some((other) => areInOnePlace(moved, other))) {
      carried.push(moved);
    }
  }
  return { openings: carried, lost: openings.length - carried.length };
}

function isInWall(opening: DrawnOpening, walls: DrawnWall[]): boolean {
  return walls.some((wall) =>
    shadowOn(wall, opening, IN_WALL).some(({ from, to }) => to - from > lengthOf(opening) - SPARE),
  );
}

function isClear(opening: DrawnOpening, walls: DrawnWall[]): boolean {
  return walls.every((wall) => whereItMeets(opening, wall).length === 0);
}

function findNewPlace(opening: DrawnOpening, redrawn: Redrawn[]): DrawnOpening | null {
  const [nearest] = redrawn
    .flatMap((rooms) => edgesFor(opening, rooms))
    .filter((edge) => lengthOf(edge) >= lengthOf(opening) + 2 * FROM_CORNER)
    .toSorted((first, second) => gapTo(opening, first) - gapTo(opening, second));
  if (!nearest) {
    return null;
  }
  const half = lengthOf(opening) / 2;
  const middle = clamp(
    alongLine(nearest, middleOf(opening)),
    half + FROM_CORNER,
    lengthOf(nearest) - half - FROM_CORNER,
  );
  return { kind: opening.kind, ...partOfLine(nearest, { from: middle - half, to: middle + half }) };
}

function edgesFor(opening: Segment, { before, after }: Redrawn): Segment[] {
  const index = edgesOf(before.corners).findIndex((edge) => isOnEdge(opening, edge));
  if (index === -1) {
    return [];
  }
  const edges = edgesOf(after.corners);
  const same = before.corners.length === after.corners.length ? edges[index] : undefined;
  return same && areParallel(same, opening) ? [same] : edges.filter((edge) => areParallel(edge, opening));
}

function gapTo(opening: Segment, edge: Segment): number {
  return Math.abs(besideLine(edge, middleOf(opening)));
}

function areInOnePlace(first: Segment, second: Segment): boolean {
  return shadowOn(first, second, IN_WALL).length > 0;
}
