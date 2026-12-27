import { edgesOf, isInside, middleOf } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import { shiftBy } from "./free-place.ts";
import type { DrawnRoom, DrawnWall, Sketch } from "./sketch.ts";
import { gapToLine, shadowOn } from "./spans.ts";
import { isOnEdge } from "./walls-around.ts";

const NEAR = 0.35;
const IN_WALL = 0.05;

export function moveInsideWith(sketch: Sketch, corners: Spot[], by: Spot): Sketch {
  const inside = wallsInside(sketch, corners);
  const move = <Line extends Segment>(line: Line): Line => {
    const [start = line.start, end = line.end] = shiftBy([line.start, line.end], by);
    return { ...line, start, end };
  };
  return {
    ...sketch,
    walls: sketch.walls.map((wall) => (inside.includes(wall) ? move(wall) : wall)),
    openings: sketch.openings.map((opening) => (isInOne(opening, inside) ? move(opening) : opening)),
  };
}

export function withoutInside(sketch: Sketch, rooms: DrawnRoom[]): Sketch {
  const inside = rooms.flatMap(({ corners }) => wallsInside(sketch, corners));
  return {
    ...sketch,
    walls: sketch.walls.filter((wall) => !inside.includes(wall)),
    openings: sketch.openings.filter((opening) => !isInOne(opening, inside)),
  };
}

function wallsInside({ walls, rooms }: Sketch, corners: Spot[]): DrawnWall[] {
  const edges = rooms.flatMap((room) => edgesOf(room.corners));
  const isIn = (spot: Spot): boolean =>
    isInside(spot, corners) || edgesOf(corners).some((edge) => gapToLine(edge, spot) < NEAR);
  return walls.filter(
    (wall) =>
      isInside(middleOf(wall), corners) &&
      [wall.start, wall.end].every((end) => isIn(end)) &&
      !edges.some((edge) => isOnEdge(wall, edge)),
  );
}

function isInOne(opening: Segment, walls: DrawnWall[]): boolean {
  return walls.some((wall) => shadowOn(wall, opening, IN_WALL).length > 0);
}
