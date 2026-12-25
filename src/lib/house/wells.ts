import { itemAt } from "../item-at.ts";
import { cornersOf, overlaps } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import { boundsOf } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Opening, Wall } from "../plan/model.ts";
import { away } from "../plan/path.ts";
import { isUnderRoof } from "../plan/roof.ts";
import { pointOnWall } from "../plan/walls.ts";
import { facingUp, upright } from "./faces.ts";
import type { Face } from "./faces.ts";
import { GROUND_HEIGHT, isFloorAt, JUST_BELOW_FLOOR, STOREY_HEIGHT } from "./level.ts";
import type { Hole, Level } from "./level.ts";
import type { HouseStair } from "./stairs.ts";

export type Well = { box: Box; floor: number; isAreaway: boolean; isUnderHouse: boolean };

const REACH = 0.9;
const MARGIN = 0.15;
const WINDOW_WELL_FLOOR = 0.7;
const PROBE = 0.3;
const KERB = 0.06;
const SHORTEST_OPENING = 0.3;
const ALL_BUT_THE_HOUSE = [0, 1, 2];

export function findWells(levels: Level[], stairs: HouseStair[]): Well[] {
  const basement = levels.find(({ base }) => base === -STOREY_HEIGHT);
  const ground = levels.find(({ base }) => base === 0);
  if (!basement || !ground) {
    return [];
  }
  const areaways = stairs
    .filter(({ startsOutside, isOpen }) => startsOutside && isOpen)
    .map((stair) => areawayOf(stair));
  const others = basement.placed.walls.flatMap((wall) =>
    wall.openings
      .filter(({ from, to }) => to - from > SHORTEST_OPENING)
      .flatMap((opening) => wellBeside(wall, opening, basement)),
  );
  return [
    ...areaways,
    ...others
      .filter(({ box }) => !areaways.some((areaway) => overlaps(areaway.box, box)))
      .map((well) => ({ ...well, isUnderHouse: isUnder(well.box, ground) })),
  ];
}

export function wellHoles(wells: Well[]): Hole[] {
  return wells
    .filter(({ isUnderHouse }) => !isUnderHouse)
    .map(({ box, isAreaway }) => ({
      corners: cornersOf(box),
      exit: isAreaway ? 1 : null,
      hasRail: isAreaway,
      walledSides: ALL_BUT_THE_HOUSE,
    }));
}

export function wellFaces({ box, floor }: Well): Face[] {
  const [nearLeft, farLeft, farRight, nearRight] = cornersOf(box);
  if (!nearLeft || !farLeft || !farRight || !nearRight) {
    return [];
  }
  const bottom = floor - JUST_BELOW_FLOOR;
  const heights = { bottom, top: KERB };
  return [
    facingUp(cornersOf(box), bottom),
    upright({ start: nearLeft, end: farLeft }, heights),
    upright({ start: farLeft, end: farRight }, { bottom, top: GROUND_HEIGHT }),
    upright({ start: farRight, end: nearRight }, heights),
  ];
}

function areawayOf({ ramps, bottom }: HouseStair): Well {
  const { at, along } = itemAt(ramps, 0).box;
  const corners = ramps.flatMap(({ box }) => cornersOf(box)).map((spot) => inFrame(spot, at, along));
  const { left, right, top, bottom: far } = boundsOf(corners);
  const middle = { x: (left + right) / 2, z: (top + far) / 2 };
  const box = {
    at: { x: at.x + along.x * middle.x - along.z * middle.z, z: at.z + along.z * middle.x + along.x * middle.z },
    along,
    width: right - left,
    depth: far - top + MARGIN * 2,
  };
  return { box, floor: bottom, isAreaway: true, isUnderHouse: false };
}

function inFrame({ x, z }: Spot, at: Spot, along: Spot): Spot {
  return {
    x: (x - at.x) * along.x + (z - at.z) * along.z,
    z: (z - at.z) * along.x - (x - at.x) * along.z,
  };
}

function wellBeside(wall: Wall, { kind, from, to }: Opening, basement: Level): Well[] {
  const middle = pointOnWall(wall, (from + to) / 2);
  const across = {
    x: -(wall.end.z - wall.start.z) / wall.length,
    z: (wall.end.x - wall.start.x) / wall.length,
  };
  const reach = wall.thickness / 2 + PROBE;
  const outward = [across, { x: -across.x, z: -across.z }].filter(
    (way) => !isFloorAt(basement, away(middle, way, reach)) && isFloorAt(basement, away(middle, way, -reach)),
  );
  return outward.map((way) => ({
    box: {
      at: away(middle, way, (wall.thickness + REACH) / 2),
      along: way,
      width: REACH,
      depth: to - from + MARGIN * 2,
    },
    floor: basement.base + (kind === "window" ? WINDOW_WELL_FLOOR : 0),
    isAreaway: false,
    isUnderHouse: false,
  }));
}

function isUnder({ at }: Box, ground: Level): boolean {
  return isUnderRoof(at, ground.cover) || ground.placed.rooms.some(({ corners }) => isInRoom(at, corners));
}

function isInRoom(spot: Spot, corners: Spot[]): boolean {
  const { left, right, top, bottom } = boundsOf(corners);
  return spot.x > left && spot.x < right && spot.z > top && spot.z < bottom;
}
