import { edgesOf, isInside, middleOf } from "../plan/geometry.ts";
import type { Segment } from "../plan/geometry.ts";
import { isInOuterWall } from "./copy-openings.ts";
import { drawRooms } from "./draw-rooms.ts";
import type { DrawnOpening, DrawnRoom, Sketch } from "./sketch.ts";
import { isOnEdge } from "./walls-around.ts";

export type Standing = "underground" | "on the ground" | "upstairs";

export function copyFloor(sketch: Sketch, standing: Standing): ReturnType<typeof drawRooms> {
  const indoors = sketch.rooms.filter(({ kind }) => kind !== "outdoor");
  const walls = sketch.walls.filter((wall) => isPartOf(wall, indoors));
  const openings = sketch.openings
    .filter(
      (opening) => isPartOf(opening, indoors) && (!isInOuterWall(opening, sketch) || leadsSomewhere(opening, standing)),
    )
    .map(({ kind, start, end }) => ({ kind, start, end }));
  return drawRooms(
    { walls, openings, rooms: indoors, stairs: [] },
    indoors.map((room, from) => ({ from, room })),
  );
}

function isPartOf(line: Segment, rooms: DrawnRoom[]): boolean {
  return rooms.some(
    ({ corners }) => isInside(middleOf(line), corners) || edgesOf(corners).some((edge) => isOnEdge(line, edge)),
  );
}

function leadsSomewhere({ kind }: DrawnOpening, standing: Standing): boolean {
  return standing === "on the ground" || (standing === "upstairs" && kind === "window");
}
