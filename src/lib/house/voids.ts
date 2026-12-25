import { triangulate } from "./cut.ts";
import { isOpenBelow } from "./level.ts";
import type { Hole, Level } from "./level.ts";

export function findVoids({ placed }: Level): Hole[] {
  return placed.rooms
    .filter((room) => isOpenBelow(room))
    .flatMap(({ corners }) => triangulate(corners))
    .map((corners) => ({ corners, exit: null, hasRail: true, walledSides: [] }));
}
