import { distanceToBox, footprint } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import { blocksTheWay } from "../plan/furniture/catalog.ts";
import type { ShownPiece } from "../plan/furniture/catalog.ts";
import { boxesInTheWay } from "../plan/furniture/way-blocked.ts";
import { distance } from "../plan/geometry.ts";
import type { Bounds, Spot } from "../plan/geometry.ts";
import type { Wall } from "../plan/model.ts";
import { spanOf } from "../plan/path.ts";
import type { Point } from "../plan/path.ts";
import { barrierOf, step } from "../plan/walk.ts";
import type { Barrier } from "../plan/walk.ts";
import { pointOnWall, wallPieces } from "../plan/walls.ts";
import { extentOf } from "./extent.ts";
import { slowNearEdge } from "./garden.ts";
import type { House } from "./house.ts";
import { isFloorAt, STOREY_HEIGHT } from "./level.ts";
import type { Level } from "./level.ts";
import { heightOn } from "./ramps.ts";
import type { HouseStair } from "./stairs.ts";
import { isPit, pitSides } from "./wells.ts";
import type { Well } from "./wells.ts";

type TallBarrier = Barrier & { bottom: number; top: number };
type HopGrounds = { house: House; barriers: Barrier[]; mayStandAt: (feet: number) => boolean };
export type Grounds = { house: House; barriers: TallBarrier[]; withShowersClosed: TallBarrier[]; home: Bounds };

const LONGEST_HOP = 0.05;
const STUCK = 1e-6;
const STEP_UP = 0.45;
const STEP_DOWN = 0.45;
const KNEE = 0.3;
const HEAD = 1.8;
const REACH_OF_FURNITURE = 2;
const SWITCH_AT = 0.57;
const NO_TREADS: number[] = [];
const STAY: Spot = { x: 0, z: 0 };

export function groundsOf(house: House, piecesByLevel: ShownPiece[][]): Grounds {
  const walls = house.levels.flatMap(({ placed, base }) => placed.walls.flatMap((wall) => wallBarriers(wall, base)));
  const closedStairs = house.stairs
    .filter(({ isOpen }) => !isOpen)
    .flatMap(({ ramps, bottom, top }) => ramps.map(({ box }) => boxBarrier(box, bottom, top + STEP_UP)));
  const dividers = house.stairs
    .filter(({ isOpen }) => isOpen)
    .flatMap((stair) =>
      stair.dividers.map(({ box, atStart, atEnd }) =>
        boxBarrier(box, Math.min(atStart.bottom, atEnd.bottom), atEnd.top),
      ),
    );
  const pits = pitSides(house.wells).map(({ start, end }) => ({
    start,
    end,
    length: distance(start, end),
    halfThickness: 0,
    bottom: -STOREY_HEIGHT,
    top: 0,
  }));
  const partsOfHouse = [...walls, ...closedStairs, ...dividers, ...pits];
  return {
    house,
    barriers: [...partsOfHouse, ...furnitureBarriers(house, piecesByLevel, boxesInTheWay)],
    withShowersClosed: [...partsOfHouse, ...furnitureBarriers(house, piecesByLevel, wholeBoxes)],
    home: extentOf(house.levels.map(({ placed }) => placed)),
  };
}

export function closeShowers(grounds: Grounds): Grounds {
  return { ...grounds, barriers: grounds.withShowersClosed };
}

export function walk(from: Point, move: Spot, { house, barriers, home }: Grounds, onlyOn?: Level): Point {
  const hops = Math.max(1, Math.ceil(Math.hypot(move.x, move.z) / LONGEST_HOP));
  const hop = { x: move.x / hops, z: move.z / hops };
  const mayStandAt = (feet: number): boolean => !onlyOn || levelOf(house, feet, onlyOn) === onlyOn;
  let at = from;
  let inTheWay = barriersAt(barriers, at.y);
  for (let count = 0; count < hops; count++) {
    const next = takeHop(at, slowNearEdge(at, hop, home), { house, barriers: inTheWay, mayStandAt });
    if (spanOf(at, next) < STUCK) {
      return at;
    }
    inTheWay = next.y === at.y ? inTheWay : barriersAt(barriers, next.y);
    at = next;
  }
  return at;
}

export function barriersAt(barriers: TallBarrier[], feet: number): Barrier[] {
  return barriers.filter(({ bottom, top }) => bottom < feet + HEAD && top > feet + KNEE);
}

export function standAt({ levels, stairs, wells }: House, spot: Spot, feet: number): number | null {
  const treads = stairs.length === 0 ? NO_TREADS : treadsAt(stairs, spot);
  const isUnderStairs = treads.some((height) => height > feet + STEP_UP && height < feet + HEAD);
  if (isUnderStairs) {
    return null;
  }
  const highest = Math.max(
    highestFloor(levels, spot, feet),
    highestPit(wells, spot, feet),
    ...treads.filter((height) => isWithinStep(height, feet)),
  );
  return highest === -Infinity ? null : highest;
}

function isWithinStep(height: number, feet: number): boolean {
  return height <= feet + STEP_UP && height >= feet - STEP_DOWN;
}

function highestFloor(levels: Level[], spot: Spot, feet: number): number {
  let highest = -Infinity;
  for (const level of levels) {
    if (level.base > highest && isWithinStep(level.base, feet) && isFloorAt(level, spot)) {
      highest = level.base;
    }
  }
  return highest;
}

function highestPit(wells: Well[], spot: Spot, feet: number): number {
  let highest = -Infinity;
  for (const well of wells) {
    const isInReach = isPit(well) && well.floor > highest && isWithinStep(well.floor, feet);
    if (isInReach && distanceToBox(spot, well.box) < LONGEST_HOP) {
      highest = well.floor;
    }
  }
  return highest;
}

function treadsAt(stairs: HouseStair[], spot: Spot): number[] {
  return stairs
    .filter(({ isOpen }) => isOpen)
    .flatMap(({ ramps }) => ramps.map((ramp) => heightOn(ramp, spot)))
    .filter((height) => height !== null);
}

export function levelOf(house: House, feet: number, current: Level): Level {
  const climbed = (feet - current.base) / STOREY_HEIGHT;
  const index = house.levels.indexOf(current);
  if (climbed > SWITCH_AT) {
    return house.levels[index + 1] ?? current;
  }
  return climbed < -SWITCH_AT ? (house.levels[index - 1] ?? current) : current;
}

function takeHop(from: Point, hop: Spot, grounds: HopGrounds): Point {
  for (const way of waysToTry(hop)) {
    const spot = step(from, way, grounds.barriers);
    const height = standAt(grounds.house, spot, from.y);
    if (height !== null && grounds.mayStandAt(height)) {
      return { ...spot, y: height };
    }
  }
  return from;
}

function waysToTry(hop: Spot): Spot[] {
  const isAlongAxis = hop.x === 0 || hop.z === 0;
  return isAlongAxis ? [hop, STAY] : [hop, { x: hop.x, z: 0 }, { x: 0, z: hop.z }];
}

function wallBarriers(wall: Wall, base: number): TallBarrier[] {
  return wallPieces(wall).map(({ from, to, bottom, top }) => ({
    start: pointOnWall(wall, from),
    end: pointOnWall(wall, to),
    length: to - from,
    halfThickness: wall.thickness / 2,
    bottom: base + bottom,
    top: base + top,
  }));
}

function furnitureBarriers(
  { levels }: House,
  piecesByLevel: ShownPiece[][],
  boxesOf: (piece: ShownPiece) => Box[],
): TallBarrier[] {
  return levels.flatMap(({ base }, index) =>
    (piecesByLevel[index] ?? []).flatMap((piece) => {
      const { bottom, height } = piece;
      const top = bottom === 0 ? REACH_OF_FURNITURE : bottom + height;
      return boxesOf(piece).map((box) => boxBarrier(box, base + bottom, base + top));
    }),
  );
}

function wholeBoxes(piece: ShownPiece): Box[] {
  return blocksTheWay(piece) ? [footprint(piece)] : [];
}

function boxBarrier(box: Box, bottom: number, top: number): TallBarrier {
  return { ...barrierOf(box), bottom, top };
}
