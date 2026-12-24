import { itemAt } from "../../item-at.ts";
import { isInside } from "../geometry.ts";
import type { Spot } from "../geometry.ts";
import type { Plan, Room, Wall } from "../model.ts";
import { findRoof, isUnderRoof } from "../roof.ts";
import type { Slab } from "../roof.ts";
import { distanceAlongWall } from "../walls.ts";
import type { PaintTarget } from "./coats.ts";
import { heightOver, outwardFrom, spotOnFace, stretchesOf, wallsMeeting } from "./stretches.ts";
import type { Stretch } from "./stretches.ts";

export type Surface = PaintTarget & { stretches: Stretch[] };

const SAME_PLANE = 0.02;
const SAME_FACING = 0.99;
const SEAM_REACH = 0.15;
const LOOK_DISTANCE = 0.25;
const LOOK_SHARES = [0.1, 0.3, 0.5, 0.7, 0.9];

export function findSurfaces(plan: Plan): Surface[] {
  const roof = findRoof(plan);
  const stretches = plan.walls.flatMap((wall) => [
    ...stretchesOf(wall, 1, plan.walls),
    ...stretchesOf(wall, -1, plan.walls),
  ]);
  return joinStretches(stretches, plan.walls)
    .filter((joined) => isIndoors(joined, roof))
    .map((joined) => ({ ...describe(joined, plan.rooms), stretches: joined }));
}

export function isOnStretch(spot: Spot, facing: Spot, stretch: Stretch): boolean {
  const along = distanceAlongWall(spot, stretch.wall);
  return (
    facesAlike(facing, outwardFrom(stretch)) &&
    Math.abs(heightOver(spot, stretch.wall, stretch.side)) < SAME_PLANE &&
    along > stretch.from - SAME_PLANE &&
    along < stretch.to + SAME_PLANE
  );
}

function joinStretches(stretches: Stretch[], walls: Wall[]): Stretch[][] {
  let groups: Stretch[][] = [];
  for (const stretch of stretches) {
    const isMet = (group: Stretch[]): boolean => group.some((member) => carriesOn(member, stretch, walls));
    const met = groups.filter((group) => isMet(group));
    groups = [...groups.filter((group) => !met.includes(group)), [...met.flat(), stretch]];
  }
  return groups;
}

function carriesOn(first: Stretch, second: Stretch, walls: Wall[]): boolean {
  if (first.wall === second.wall || !facesAlike(outwardFrom(first), outwardFrom(second))) {
    return false;
  }
  const ends = [spotOnFace(second, second.from), spotOnFace(second, second.to)];
  if (ends.some((end) => Math.abs(heightOver(end, first.wall, first.side)) > SAME_PLANE)) {
    return false;
  }
  const reach = ends.map((end) => distanceAlongWall(end, first.wall));
  const seamStart = Math.max(first.from, Math.min(...reach));
  const seamEnd = Math.min(first.to, Math.max(...reach));
  const seam = (seamStart + seamEnd) / 2;
  const isTouching = seamStart - seamEnd < SAME_PLANE;
  return isTouching && !wallsMeeting(first.wall, first.side, walls).some((at) => Math.abs(at - seam) < SEAM_REACH);
}

function facesAlike(first: Spot, second: Spot): boolean {
  return first.x * second.x + first.z * second.z > SAME_FACING;
}

function isIndoors(stretches: Stretch[], roof: Slab[]): boolean {
  const looks = stretches.flatMap((stretch) =>
    LOOK_SHARES.map((share) =>
      isUnderRoof(spotOnFace(stretch, stretch.from + (stretch.to - stretch.from) * share, LOOK_DISTANCE), roof),
    ),
  );
  return looks.filter(Boolean).length > looks.length / 2;
}

function describe(stretches: Stretch[], rooms: Room[]): PaintTarget {
  const longest = itemAt(
    stretches.toSorted((first, second) => lengthOf(second) - lengthOf(first)),
    0,
  );
  const middle = (longest.from + longest.to) / 2;
  const inFront = spotOnFace(longest, middle, LOOK_DISTANCE);
  const room = rooms.find(({ corners }) => isInside(inFront, corners));
  return { at: { ...spotOnFace(longest, middle), part: "wall" }, name: room ? `${room.name} wall` : "Wall" };
}

function lengthOf({ from, to }: Stretch): number {
  return to - from;
}
