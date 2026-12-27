import { itemAt } from "../item-at.ts";
import { isInside } from "./geometry.ts";
import type { Spot } from "./geometry.ts";
import type { Opening, Plan, Room, Wall } from "./model.ts";
import { away } from "./path.ts";
import { findRoof, isUnderRoof } from "./roof.ts";
import type { Slab } from "./roof.ts";
import type { RoomKind } from "./schema.ts";
import { BODY_RADIUS } from "./walk.ts";
import { pointOnWall } from "./walls.ts";

export type FrontDoor = { wall: Wall; opening: Opening; middle: Spot; inward: Spot; into: Room | null };

type Side = { way: Spot; room: Room | null; isIndoors: boolean };
type Sides = { inside: Side; outside: Side; middle: Spot };
type Home = { plan: Plan; roof: Slab[] };
type Candidate = { door: FrontDoor; rank: number[] };

export const WIDEST_FRONT_DOOR = 2;
const USUAL_FRONT_DOOR = 1.4;
const LOOK_DISTANCES = [0.3, 0.15, 0.5];
const WELCOME = new Map<RoomKind, number>([
  ["hallway", 0],
  ["living", 1],
  ["bedroom", 3],
  ["bathroom", 4],
  ["closet", 5],
]);
const ANY_OTHER_ROOM = 2;
const FRONT_PORCH = /^(?!.*\b(?:back|rear|side|screened)\b).*\b(?:porch|portico|stoop|entry)\b/iu;

export function findFrontDoors(plan: Plan, roof = findRoof(plan)): FrontDoor[] {
  const candidates = plan.walls.flatMap((wall) =>
    wall.openings
      .filter(({ kind, from, to }) => kind === "door" && to - from > BODY_RADIUS * 2)
      .map((opening) => considerDoor(wall, opening, { plan, roof })),
  );
  return candidates
    .filter((candidate) => candidate !== null)
    .toSorted((first, second) => compareRanks(first.rank, second.rank))
    .map(({ door }) => door);
}

export function findGarageDoors(plan: Plan, roof = findRoof(plan)): FrontDoor[] {
  return plan.walls.flatMap((wall) =>
    wall.openings
      .filter(({ kind, from, to }) => kind !== "window" && to - from > WIDEST_FRONT_DOOR)
      .flatMap((opening) => {
        const sides = sidesOf(wall, opening, { plan, roof });
        return sides && isRolledUp(opening, sides.inside.room)
          ? [{ wall, opening, middle: sides.middle, inward: sides.inside.way, into: sides.inside.room }]
          : [];
      }),
  );
}

function considerDoor(wall: Wall, opening: Opening, home: Home): Candidate | null {
  const sides = sidesOf(wall, opening, home);
  const width = opening.to - opening.from;
  const isChosen = opening.isFront === true;
  if (!sides || (isGarageDoor(sides.inside.room, width) && !(isChosen && width <= WIDEST_FRONT_DOOR))) {
    return null;
  }
  const { inside, outside, middle } = sides;
  return {
    door: { wall, opening, middle, inward: inside.way, into: inside.room },
    rank: [
      isChosen ? 0 : 1,
      outside.room && !FRONT_PORCH.test(outside.room.name) ? 1 : 0,
      welcomeOf(inside.room),
      width > USUAL_FRONT_DOOR ? 1 : 0,
      -middle.z,
    ],
  };
}

function sidesOf(wall: Wall, opening: Opening, home: Home): Sides | null {
  const middle = pointOnWall(wall, (opening.from + opening.to) / 2);
  const across = {
    x: -(wall.end.z - wall.start.z) / wall.length,
    z: (wall.end.x - wall.start.x) / wall.length,
  };
  const sides = [across, { x: -across.x, z: -across.z }].map((way) => lookThrough(way, middle, wall, home));
  const inside = sides.find(({ isIndoors }) => isIndoors);
  const outside = sides.find(({ isIndoors }) => !isIndoors);
  return inside && outside ? { inside, outside, middle } : null;
}

function lookThrough(way: Spot, middle: Spot, wall: Wall, { plan, roof }: Home): Side {
  const spots = LOOK_DISTANCES.map((reach) => away(middle, way, wall.thickness / 2 + reach));
  const room = spots.map((spot) => plan.rooms.find(({ corners }) => isInside(spot, corners))).find(Boolean) ?? null;
  return { way, room, isIndoors: room ? room.kind !== "outdoor" : isUnderRoof(itemAt(spots, 0), roof) };
}

function isRolledUp({ kind }: Opening, room: Room | null): boolean {
  return room ? room.kind === "garage" : kind === "door";
}

function isGarageDoor(room: Room | null, width: number): boolean {
  return room ? room.kind === "garage" : width > WIDEST_FRONT_DOOR;
}

function welcomeOf(room: Room | null): number {
  return (room && WELCOME.get(room.kind)) ?? ANY_OTHER_ROOM;
}

function compareRanks(first: number[], second: number[]): number {
  return first.map((value, index) => value - itemAt(second, index)).find((difference) => difference !== 0) ?? 0;
}
