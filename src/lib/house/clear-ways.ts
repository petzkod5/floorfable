import { itemAt } from "../item-at.ts";
import { clamp } from "../plan/geometry.ts";
import type { Wall } from "../plan/model.ts";
import { between } from "../plan/path.ts";
import type { Point } from "../plan/path.ts";
import { pointOnWall, WALL_HEIGHT } from "../plan/walls.ts";
import type { Level } from "./level.ts";
import { movePlan } from "./move-plan.ts";
import type { Ramp } from "./ramps.ts";
import type { HouseStair } from "./stairs.ts";

type Gap = { from: number; to: number };

const HEADROOM = 2;
const SHORTEST_WALL = 0.15;
const NEARLY_PARALLEL = 0.2;

export function clearWays(level: Level, stairs: HouseStair[]): Level {
  const open = stairs.filter(({ isOpen }) => isOpen);
  const gapsByWall = new Map(
    level.placed.walls.map((wall) => [
      wall,
      wall.exterior ? [] : open.flatMap((stair) => gapsFor(stair, wall, level.base)),
    ]),
  );
  if ([...gapsByWall.values()].every((gaps) => gaps.length === 0)) {
    return level;
  }
  const walls = [...gapsByWall].flatMap(([wall, gaps]) => (gaps.length > 0 ? cutWall(wall, gaps) : [wall]));
  const placed = { ...level.placed, walls };
  return { ...level, placed, plan: movePlan(placed, { x: -level.shift.x, z: -level.shift.z }) };
}

function gapsFor({ ramps }: HouseStair, wall: Wall, base: number): Gap[] {
  const path = ramps.flatMap((ramp) => endsOf(ramp));
  const reach = itemAt(ramps, 0).box.depth / 2;
  return path.slice(1).flatMap((end, index) => {
    const crossing = crossingOf(itemAt(path, index), end, wall);
    if (!crossing || crossing.height + HEADROOM < base || crossing.height > base + WALL_HEIGHT) {
      return [];
    }
    const { along } = crossing;
    const isWayThrough = wall.openings.some(({ kind, from, to }) => kind !== "window" && along > from && along < to);
    return isWayThrough ? [] : [{ from: along - reach, to: along + reach }];
  });
}

function endsOf({ box, low, high }: Ramp): Point[] {
  const { at, along, width } = box;
  if (low === high) {
    return [{ ...at, y: low }];
  }
  const x = (along.x * width) / 2;
  const z = (along.z * width) / 2;
  return [
    { x: at.x - x, y: low, z: at.z - z },
    { x: at.x + x, y: high, z: at.z + z },
  ];
}

function crossingOf(start: Point, end: Point, wall: Wall): { along: number; height: number } | null {
  const way = { x: end.x - start.x, z: end.z - start.z };
  const unit = { x: (wall.end.x - wall.start.x) / wall.length, z: (wall.end.z - wall.start.z) / wall.length };
  const cross = way.x * unit.z - way.z * unit.x;
  if (Math.abs(cross) <= NEARLY_PARALLEL * Math.hypot(way.x, way.z)) {
    return null;
  }
  const from = { x: wall.start.x - start.x, z: wall.start.z - start.z };
  const share = (from.x * unit.z - from.z * unit.x) / cross;
  const along = (from.x * way.z - from.z * way.x) / cross;
  const isOnBoth = share >= 0 && share <= 1 && along >= 0 && along <= wall.length;
  return isOnBoth ? { along, height: between(start, end, share).y } : null;
}

function cutWall(wall: Wall, gaps: Gap[]): Wall[] {
  let pieces = [wall];
  for (const { from, to } of gaps.toSorted((first, second) => second.from - first.from)) {
    const [first, ...rest] = pieces;
    pieces = first ? [...splitAt(first, clamp(from, 0, first.length), clamp(to, 0, first.length)), ...rest] : rest;
  }
  return pieces.filter(({ length }) => length > SHORTEST_WALL);
}

function splitAt(wall: Wall, from: number, to: number): Wall[] {
  const before = wall.openings.filter((opening) => opening.to <= from);
  const after = wall.openings.filter((opening) => opening.from >= to);
  return [
    { ...wall, end: pointOnWall(wall, from), length: from, extendEnd: 0, openings: before },
    {
      ...wall,
      start: pointOnWall(wall, to),
      length: wall.length - to,
      extendStart: 0,
      openings: after.map((opening) => ({ ...opening, from: opening.from - to, to: opening.to - to })),
    },
  ];
}
