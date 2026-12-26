import { itemAt } from "../item-at.ts";
import { cornersOf, overlaps } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import { boundsOf, distance } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import type { Opening, Wall } from "../plan/model.ts";
import { away } from "../plan/path.ts";
import { isUnderRoof } from "../plan/roof.ts";
import { pointOnWall } from "../plan/walls.ts";
import { cutFaces } from "./cut-faces.ts";
import { facingUp, upright } from "./faces.ts";
import type { Face } from "./faces.ts";
import { GROUND_HEIGHT, isFloorAt, JUST_BELOW_FLOOR, STOREY_HEIGHT } from "./level.ts";
import type { Hole, Level } from "./level.ts";
import { directionFrom } from "./ramps.ts";
import type { HouseStair } from "./stairs.ts";

export type Well = { box: Box; floor: number; isAreaway: boolean; isUnderHouse: boolean };

const REACH = 0.9;
const MARGIN = 0.15;
const LEAST_MARGIN = 0.02;
const WINDOW_WELL_FLOOR = 0.7;
const PROBE = 0.3;
const SEARCH_STEP = 0.1;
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
  const besideOpenings = basement.placed.walls.flatMap((wall) =>
    wall.openings
      .filter(({ from, to }) => to - from > SHORTEST_OPENING)
      .flatMap((opening) => wellBeside(wall, opening, basement)),
  );
  return [...areaways, ...besideOpenings.map((well) => ({ ...well, isUnderHouse: isUnder(well.box, ground) }))];
}

export function isPit({ floor }: Well): boolean {
  return floor === -STOREY_HEIGHT;
}

export function wellHoles(wells: Well[]): Hole[] {
  return wells
    .filter(({ isUnderHouse }) => !isUnderHouse)
    .map((well) => ({
      corners: cornersOf(well.box),
      exit: well.isAreaway ? 1 : null,
      hasRail: isPit(well),
      walledSides: ALL_BUT_THE_HOUSE,
    }));
}

export function wellFaces(wells: Well[]): Face[] {
  return wells.flatMap((well, index) => {
    const floor = facingUp(cornersOf(well.box), well.floor - JUST_BELOW_FLOOR);
    const drawn = wells.slice(0, index).filter((other) => other.floor === well.floor);
    const deeper = wells.filter((other) => other.floor < well.floor);
    return [...cutFaces([floor], outlinesOf([...drawn, ...deeper])), ...standingSides(well, wells)];
  });
}

export function pitSides(wells: Well[]): Segment[] {
  return wells
    .filter((well) => isPit(well))
    .flatMap((well) => standingSides(well, wells))
    .map((face) => {
      const start = itemAt(face, 0);
      return { start, end: itemAt(farthestFirst(face, start), 0) };
    });
}

function farthestFirst(face: Face, from: Spot): Face {
  return face.toSorted((first, second) => distance(second, from) - distance(first, from));
}

function standingSides(well: Well, wells: Well[]): Face[] {
  const others = wells.filter((other) => other !== well);
  const deep = others.filter(({ floor }) => floor <= well.floor);
  const higher = others.filter(({ box, floor }) => floor > well.floor && overlaps(box, well.box));
  const bottom = well.floor - JUST_BELOW_FLOOR;
  const [ledge] = higher;
  if (!ledge) {
    return cutFaces(sidesOf(well, bottom), outlinesOf(deep));
  }
  return [
    ...cutFaces(sidesOf(well, bottom, ledge.floor), outlinesOf(deep)),
    ...cutFaces(sidesOf(well, ledge.floor), outlinesOf([...deep, ...higher])),
  ];
}

function outlinesOf(wells: Well[]): Spot[][] {
  return wells.map(({ box }) => cornersOf(box));
}

function sidesOf({ box, isUnderHouse }: Well, bottom: number, highest = Infinity): Face[] {
  const [nearLeft, farLeft, farRight, nearRight] = cornersOf(box);
  if (!nearLeft || !farLeft || !farRight || !nearRight) {
    return [];
  }
  const [besides, ahead] = isUnderHouse ? [-JUST_BELOW_FLOOR, -JUST_BELOW_FLOOR] : [KERB, GROUND_HEIGHT];
  const heights = { bottom, top: Math.min(besides, highest) };
  return [
    upright({ start: nearLeft, end: farLeft }, heights),
    upright({ start: farLeft, end: farRight }, { bottom, top: Math.min(ahead, highest) }),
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

function wellBeside(wall: Wall, opening: Opening, basement: Level): Well[] {
  const middle = pointOnWall(wall, (opening.from + opening.to) / 2);
  const across = {
    x: -(wall.end.z - wall.start.z) / wall.length,
    z: (wall.end.x - wall.start.x) / wall.length,
  };
  const reach = wall.thickness / 2 + PROBE;
  const outward = [across, { x: -across.x, z: -across.z }].filter(
    (way) => !isFloorAt(basement, away(middle, way, reach)) && isFloorAt(basement, away(middle, way, -reach)),
  );
  return outward.map((way) => ({
    box: boxBeside(wall, opening, { way, basement }),
    floor: basement.base + (opening.kind === "window" ? WINDOW_WELL_FLOOR : 0),
    isAreaway: false,
    isUnderHouse: false,
  }));
}

function boxBeside(wall: Wall, opening: Opening, { way, basement }: { way: Spot; basement: Level }): Box {
  const { from, to } = opening;
  const face = wall.thickness / 2;
  const inFrontOf = (along: number): Spot => away(pointOnWall(wall, along), way, face + PROBE);
  const along = directionFrom(wall.start, wall.end);
  const back = { x: -along.x, z: -along.z };
  const start = from - Math.max(gapAhead(inFrontOf(from), back, { most: MARGIN, basement }), LEAST_MARGIN);
  const end = to + Math.max(gapAhead(inFrontOf(to), along, { most: MARGIN, basement }), LEAST_MARGIN);
  const far = face + PROBE + gapAhead(inFrontOf((from + to) / 2), way, { most: REACH - PROBE, basement });
  const at = away(pointOnWall(wall, (start + end) / 2), way, far / 2);
  return { at, along: way, width: far, depth: end - start };
}

function gapAhead(spot: Spot, way: Spot, { most, basement }: { most: number; basement: Level }): number {
  let gap = 0;
  while (gap < most && !isFloorAt(basement, away(spot, way, gap + SEARCH_STEP))) {
    gap += SEARCH_STEP;
  }
  return Math.min(gap, most);
}

function isUnder({ at }: Box, ground: Level): boolean {
  return isUnderRoof(at, ground.cover) || ground.placed.rooms.some(({ corners }) => isInRoom(at, corners));
}

function isInRoom(spot: Spot, corners: Spot[]): boolean {
  const { left, right, top, bottom } = boundsOf(corners);
  return spot.x > left && spot.x < right && spot.z > top && spot.z < bottom;
}
