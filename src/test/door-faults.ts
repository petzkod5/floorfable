import { furnishHouse } from "../lib/house/furnish-house.ts";
import type { House } from "../lib/house/house.ts";
import type { Level } from "../lib/house/level.ts";
import { moved } from "../lib/house/move-plan.ts";
import { standingDoors } from "../lib/house/standing-doors.ts";
import type { StandingDoor } from "../lib/house/standing-doors.ts";
import { itemAt } from "../lib/item-at.ts";
import { cornersOf, footprint, overlaps, wallBox } from "../lib/plan/box.ts";
import { boxOfBar } from "../lib/plan/casings.ts";
import type { Span } from "../lib/plan/casings.ts";
import { doorFrame } from "../lib/plan/door-frames.ts";
import type { ShownPiece } from "../lib/plan/furniture/catalog.ts";
import { distance, isInside } from "../lib/plan/geometry.ts";
import type { Spot } from "../lib/plan/geometry.ts";
import type { Opening, Wall } from "../lib/plan/model.ts";
import { spotOnFace } from "../lib/plan/paint/stretches.ts";
import type { Side } from "../lib/plan/paint/stretches.ts";
import { WALL_HEIGHT } from "../lib/plan/walls.ts";

type Doorway = { wall: Wall; opening: Opening };

const SIDES: Side[] = [1, -1];
const JUST_OUT = 0.008;
const IN_FRONT = 0.05;

export function doorwaysOf({ placed: { walls } }: Level): Doorway[] {
  return walls.flatMap((wall) =>
    wall.openings.filter(({ kind }) => kind !== "window").map((opening) => ({ wall, opening })),
  );
}

export function faultsOfFrame({ wall, opening }: Doorway, { placed, holes }: Level): string[] {
  const { walls, rooms } = placed;
  const floorOpenings = holes.filter(({ walledSides }) => walledSides.length === 0).map(({ corners }) => corners);
  const bars = doorFrame(wall, opening, { walls, floorOpenings }).map((bar) => ({ ...bar, box: boxOfBar(wall, bar) }));
  const solid = walls.map((other) => cornersOf(wallBox(other)));
  const isSeen = (spot: Spot): boolean => !solid.some((corners) => isInside(spot, corners));
  const roomsBeside = (spans: Span[], side: Side): Set<string | undefined> =>
    new Set(
      spans
        .flatMap(({ from, to }) => Array.from({ length: 41 }, (_, index) => from + ((to - from) * index) / 40))
        .map((along) => spotOnFace({ wall, side }, along, JUST_OUT))
        .filter((spot) => isSeen(spot))
        .map((spot) => rooms.find(({ corners }) => isInside(spot, corners))?.name),
    );
  const reachesPast = SIDES.some((side) => {
    const own = roomsBeside([opening], side);
    return [...roomsBeside(bars, side)].some((room) => !own.has(room));
  });
  const others = wall.openings.filter((other) => other !== opening);
  const [start, end] = bars;
  const feet = [start, end].flatMap((bar) => (bar ? cornersOf(bar.box) : [])).filter((foot) => isSeen(foot));
  return [
    ...(bars.length === 0 ? ["has no frame"] : []),
    ...(reachesPast ? ["reaches into another room"] : []),
    ...(others.some((other) => bars.some(({ from, to }) => from < other.to && to > other.from))
      ? ["covers another opening"]
      : []),
    ...(feet.some((foot) => floorOpenings.some((corners) => isInside(foot, corners))) ? ["hangs over the stairs"] : []),
  ];
}

export function doorsOn(house: House, level: Level): StandingDoor[] {
  return standingDoors({ level, stairs: house.stairs, pieces: piecesOn(house, level) });
}

function piecesOn(house: House, level: Level): ShownPiece[] {
  return itemAt(furnishHouse(house), house.levels.indexOf(level));
}

export function faultsOfDoors(house: House, level: Level): string[] {
  const { walls } = level.placed;
  const pieces = piecesOn(house, level);
  const steps = house.stairs.filter(({ bottom, top }) => bottom === level.base || top === level.base);
  const inTheWay = [
    ...pieces.map((piece) => ({ what: "furniture", box: footprint(piece) })),
    ...steps.flatMap(({ ramps }) => ramps.map(({ box }) => ({ what: "stairs", box }))),
  ];
  return doorsOn(house, level).flatMap(({ kind, wall, target, painted }) => {
    const own = walls[level.plan.walls.indexOf(wall)] ?? wall;
    const others = walls.filter((other) => other !== own).map((other) => ({ what: "a wall", box: wallBox(other) }));
    const middle = moved(target.at, level.shift);
    const openings = walls
      .flatMap((one) => one.openings.map((opening) => wallBox(one, opening, IN_FRONT)))
      .filter(({ at }) => distance(at, middle) > JUST_OUT)
      .map((box) => ({ what: "another opening", box }));
    const boxes = painted.filter(({ tilt = 0 }) => tilt === 0).map((bar) => boxOfBar(own, bar));
    return [
      ...[...inTheWay, ...others, ...openings]
        .filter(({ box }) => boxes.some((part) => overlaps(part, box)))
        .map(({ what }) => `${kind} door cuts through ${what}`),
      ...(painted.some(({ bottom, top }) => bottom < 0 || top > WALL_HEIGHT) ? [`${kind} door is too high`] : []),
    ];
  });
}
