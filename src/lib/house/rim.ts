import { itemAt } from "../item-at.ts";
import { cornersOf, isWithin, wallBox } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import { distance, edgesOf, inFrame, spotBetween } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Wall } from "../plan/model.ts";
import { SIDES, wallsMeeting } from "../plan/paint/stretches.ts";
import { cutsBeside } from "../plan/wall-cuts.ts";
import { directionOf, goesOnAbove, pointOnWall, WALL_HEIGHT } from "../plan/walls.ts";
import { PROUD } from "./around-walls.ts";
import { sideOf, wound } from "./cut.ts";
import { blockUnderFloor } from "./faces.ts";
import type { Face, Heights } from "./faces.ts";
import { STOREY_HEIGHT } from "./level.ts";
import type { Level } from "./level.ts";
import { isLanding } from "./ramps.ts";
import type { Ramp } from "./ramps.ts";
import { cornersOfOpenings } from "./stairs.ts";
import type { HouseStair } from "./stairs.ts";

type Span = { from: number; to: number };
type Joint = { isCovered: boolean; shaft: Box[] };

const SHORTEST = 0.01;
const BESIDE_A_LANE = 0.05;
const INTO_THE_WALL = 0.004;
const NEARLY_PARALLEL = 0.9;
const NEAR_A_CORNER = 0.3;
const AWAY_FROM_THE_END = 0.08;

export function rimOf(
  { placed, base }: Pick<Level, "placed" | "base">,
  stairs: HouseStair[],
  wallsAbove: Wall[] = [],
): Face[] {
  const heights = { bottom: base + WALL_HEIGHT, top: base + STOREY_HEIGHT };
  const flights = stairs
    .filter(({ isOpen, bottom }) => isOpen && bottom === base)
    .flatMap(({ ramps }) => ramps.filter((ramp) => !isLanding(ramp)));
  const corners = stairs
    .filter(({ isOpen }) => isOpen)
    .flatMap(({ ramps }) => ramps.flatMap(({ box }) => cornersOf(box)));
  const shaft = stairs.filter(({ isOpen }) => isOpen).flatMap(({ ramps }) => ramps.map(({ box }) => box));
  const openings = cornersOfOpenings(stairs, base);
  const standing = [
    ...wallsAbove.map((wall) => wallBox(wall)),
    ...stairs
      .filter(({ bottom, top }) => [bottom, top].includes(heights.top))
      .flatMap(({ dividers }) => dividers.map(({ box }) => box)),
  ];
  return placed.walls.flatMap((wall) =>
    spansOutside(
      wall,
      flights.filter((flight) => crosses(wall, flight)).map(({ box }) => cornersOf(box)),
    )
      .flatMap((span) => besideWindows(span, wall))
      .flatMap((span) => cutAt(span, [...cornersOfShaft(wall, placed.walls, corners), ...cutsBeside(wall, openings)]))
      .flatMap((span) =>
        overJoints(blockUnderFloor(justOver(wall, span), heights), heights, {
          isCovered: isUnder(standing, wall, span),
          shaft,
        }),
      ),
  );
}

function besideWindows(span: Span, { openings }: Wall): Span[] {
  let left = [span];
  for (const window of openings.filter((opening) => goesOnAbove(opening))) {
    left = left.flatMap((one) => withoutSpan(one, window));
  }
  return left;
}

function justOver(wall: Wall, span: Span): Box {
  const box = wallBox(wall, span);
  return { ...box, depth: box.depth + PROUD * 2 };
}

function overJoints(faces: Face[], { bottom, top }: Heights, { isCovered, shaft }: Joint): Face[] {
  const past = new Map([
    [bottom, bottom - INTO_THE_WALL],
    [top, isCovered ? top + INTO_THE_WALL : top],
  ]);
  return faces.map((face) =>
    shaft.some((lane) => isBesideLane(face, lane))
      ? face.map((point) => ({ ...point, y: past.get(point.y) ?? point.y }))
      : face,
  );
}

function isBesideLane(face: Face, lane: Box): boolean {
  const isLevel = face.every(({ y }) => y === face[0]?.y);
  const middle = spotBetween(itemAt(face, 0), itemAt(face, 1), 0.5);
  return !isLevel && isWithin(BESIDE_A_LANE, middle, lane);
}

function isUnder(standing: Box[], wall: Wall, { from, to }: Span): boolean {
  const inFrom = Math.min(AWAY_FROM_THE_END, (to - from) / 2);
  return [from + inFrom, (from + to) / 2, to - inFrom]
    .map((along) => pointOnWall(wall, along))
    .every((spot) =>
      standing.some(({ at, along, width, depth }) => {
        const { x: ahead, z: aside } = inFrame(spot, at, along);
        return Math.abs(ahead) <= width / 2 && Math.abs(aside) <= depth / 2;
      }),
    );
}

function cornersOfShaft(wall: Wall, walls: Wall[], corners: Spot[]): number[] {
  return SIDES.flatMap((side) => wallsMeeting(wall, side, walls)).filter((at) =>
    corners.some((corner) => distance(pointOnWall(wall, at), corner) < NEAR_A_CORNER),
  );
}

function cutAt({ from, to }: Span, cuts: number[]): Span[] {
  const inside = cuts.filter((cut) => cut > from + SHORTEST && cut < to - SHORTEST);
  const starts = [from, ...inside.toSorted((first, second) => first - second)];
  return starts
    .map((start, index) => ({ from: start, to: starts[index + 1] ?? to }))
    .filter((span) => span.to - span.from > SHORTEST);
}

function crosses(wall: Wall, { box: { along } }: Ramp): boolean {
  const way = directionOf(wall);
  return Math.abs(way.x * along.x + way.z * along.z) < NEARLY_PARALLEL;
}

function spansOutside(wall: Wall, holes: Spot[][]): Span[] {
  let left: Span[] = [{ from: -wall.extendStart, to: wall.length + wall.extendEnd }];
  for (const hole of holes) {
    const { from, to } = spanInside(wall, hole);
    if (to - from > SHORTEST) {
      left = left.flatMap((span) => withoutSpan(span, { from, to }));
    }
  }
  return left;
}

function withoutSpan(span: Span, { from, to }: Span): Span[] {
  return [
    { from: span.from, to: Math.min(span.to, from) },
    { from: Math.max(span.from, to), to: span.to },
  ].filter((left) => left.to - left.from > SHORTEST);
}

function spanInside(wall: Wall, hole: Spot[]): Span {
  const span = { from: -wall.extendStart, to: wall.length + wall.extendEnd };
  const [start, end] = [pointOnWall(wall, 0), pointOnWall(wall, wall.length)];
  for (const edge of edgesOf(wound(hole)).filter((side) => distance(side.start, side.end) > 0)) {
    const [first, last] = [sideOf(start, edge), sideOf(end, edge)];
    const crossing = (wall.length * first) / (first - last);
    if (first === last) {
      span.to = first < 0 ? span.from : span.to;
    } else if (last > first) {
      span.from = Math.max(span.from, crossing);
    } else {
      span.to = Math.min(span.to, crossing);
    }
  }
  return span;
}
