import { itemAt } from "../item-at.ts";
import { wallBox } from "../plan/box.ts";
import { boxOfBar, roomForCasing } from "../plan/casings.ts";
import type { FrameBar } from "../plan/casings.ts";
import { findGarageDoors, WIDEST_FRONT_DOOR } from "../plan/front-doors.ts";
import type { FrontDoor } from "../plan/front-doors.ts";
import type { Plan, Wall } from "../plan/model.ts";
import { onStorey } from "../plan/paint/coats.ts";
import type { PaintTarget } from "../plan/paint/coats.ts";
import { doorIn } from "../plan/paint/doors.ts";
import type { Side } from "../plan/paint/stretches.ts";
import { DOOR_TOP, WALL_HEIGHT } from "../plan/walls.ts";
import { frontDoorOf } from "./front-door.ts";
import { LOWEST_OF_GARAGE_DOOR, rollUp } from "./garage-door.ts";
import type { Level } from "./level.ts";
import { Obstacles } from "./obstacles.ts";
import type { Furnished } from "./obstacles.ts";
import { hangLeaf, LEAF_BOTTOM } from "./open-leaf.ts";
import type { Doorway, Leaf } from "./open-leaf.ts";

export type StandingDoor = {
  kind: "front" | "garage";
  wall: Wall;
  target: PaintTarget;
  side: Side;
  room: number | null;
  outlines: FrameBar[];
  painted: FrameBar[];
  handles: FrameBar[];
};

const WIDEST_LEAF = 1.25;
const AROUND_A_LEAF = 0.006;

const onShow = new WeakMap<Plan, StandingDoor[]>();

export function standingDoors(home: Furnished): StandingDoor[] {
  const { plan } = home.level;
  const doors = findDoors(home);
  const before = onShow.get(plan);
  if (before && JSON.stringify(before) === JSON.stringify(doors)) {
    return before;
  }
  onShow.set(plan, doors);
  return doors;
}

function findDoors(home: Furnished): StandingDoor[] {
  const { placed, cover } = home.level;
  const front = frontDoorOf(home.level);
  return [
    ...(front ? openFrontDoor(front, home) : []),
    ...findGarageDoors(placed, cover).flatMap((door) => openGarageDoor(door, home)),
  ];
}

function openFrontDoor(door: FrontDoor, home: Furnished): StandingDoor[] {
  const doorway = doorwayOf(door, home.level);
  if (!doorway || door.opening.to - door.opening.from > WIDEST_FRONT_DOOR) {
    return [];
  }
  const leaves = hangLeaves(doorway, new Obstacles(door, home, { bottom: LEAF_BOTTOM, top: DOOR_TOP }));
  const drawn = {
    outlines: leaves.map(({ slab }) => slab),
    painted: leaves.flatMap(({ slab, panels }) => [slab, ...panels]),
    handles: leaves.map(({ handle }) => handle),
  };
  return leaves.length > 0
    ? [{ kind: "front", ...ownPlaceOf(door, "Front door", home.level), side: doorway.inward, ...drawn }]
    : [];
}

function openGarageDoor(door: FrontDoor, home: Furnished): StandingDoor[] {
  const doorway = doorwayOf(door, home.level);
  if (!doorway) {
    return [];
  }
  const { space, painted } = rollUp(doorway);
  const isFree = new Obstacles(door, home, { bottom: LOWEST_OF_GARAGE_DOOR, top: WALL_HEIGHT }).leaveFree(
    boxOfBar(door.wall, space),
  );
  const drawn = { outlines: [space], painted, handles: [] };
  return isFree
    ? [{ kind: "garage", ...ownPlaceOf(door, "Garage door", home.level), side: doorway.inward, ...drawn }]
    : [];
}

function hangLeaves(doorway: Doorway, obstacles: Obstacles): Leaf[] {
  const { from, to } = doorway.clear;
  if (to - from <= WIDEST_LEAF) {
    const leaf = hangLeaf(doorway, to - from - AROUND_A_LEAF, [-1, 1], obstacles);
    return leaf ? [leaf] : [];
  }
  const width = (to - from) / 2 - AROUND_A_LEAF;
  const left = hangLeaf(doorway, width, [-1], obstacles);
  const right = hangLeaf(doorway, width, [1], obstacles);
  return left && right ? [left, right] : [];
}

function doorwayOf({ wall, opening, inward }: FrontDoor, { placed: { walls } }: Level): Doorway | null {
  const room = roomForCasing(wall, opening, walls);
  const { along } = wallBox(wall);
  const isOnRight = inward.z * along.x - inward.x * along.z > 0;
  return room && { wall, walls, clear: room.inner, inward: isOnRight ? 1 : -1 };
}

function ownPlaceOf(
  { wall, opening, into }: FrontDoor,
  name: string,
  level: Level,
): Pick<StandingDoor, "wall" | "target" | "room"> {
  const own = itemAt(level.plan.walls, level.placed.walls.indexOf(wall));
  return {
    wall: own,
    target: onStorey(doorIn(own, opening, name), level.storey),
    room: into && level.placed.rooms.indexOf(into),
  };
}
