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
import { isPit, pitSides } from "./wells.ts";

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
  for (let count = 0; count < hops; count++) {
    const next = takeHop(at, slowNearEdge(at, hop, home), { house, barriers: barriersAt(barriers, at.y), mayStandAt });
    if (spanOf(at, next) < STUCK) {
      return at;
    }
    at = next;
  }
  return at;
}

export function barriersAt(barriers: TallBarrier[], feet: number): Barrier[] {
  return barriers.filter(({ bottom, top }) => bottom < feet + HEAD && top > feet + KNEE);
}

export function standAt({ levels, stairs, wells }: House, spot: Spot, feet: number): number | null {
  const floors = levels.filter((level) => isFloorAt(level, spot)).map(({ base }) => base);
  const pits = wells
    .filter((well) => isPit(well) && distanceToBox(spot, well.box) < LONGEST_HOP)
    .map(({ floor }) => floor);
  const treads = stairs
    .filter(({ isOpen }) => isOpen)
    .flatMap(({ ramps }) => ramps.map((ramp) => heightOn(ramp, spot)))
    .filter((height) => height !== null);
  const isUnderStairs = treads.some((height) => height > feet + STEP_UP && height < feet + HEAD);
  const highest = Math.max(...[...floors, ...pits, ...treads].filter((height) => height <= feet + STEP_UP));
  return isUnderStairs || highest < feet - STEP_DOWN ? null : highest;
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
  const ways = [hop, { x: hop.x, z: 0 }, { x: 0, z: hop.z }];
  for (const way of ways) {
    const spot = step(from, way, grounds.barriers);
    const height = standAt(grounds.house, spot, from.y);
    if (height !== null && grounds.mayStandAt(height)) {
      return { ...spot, y: height };
    }
  }
  return from;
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
