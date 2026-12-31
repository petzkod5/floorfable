import { itemAt } from "../item-at.ts";
import { distanceToBox } from "./box.ts";
import type { Box } from "./box.ts";
import { boundsOf, clamp, distance, isInside, spotBetween } from "./geometry.ts";
import type { Segment, Spot } from "./geometry.ts";
import type { Plan } from "./model.ts";
import { away } from "./path.ts";
import { distanceToWall, pointOnWall, wallPieces } from "./walls.ts";

export type Barrier = Segment & { length: number; halfThickness: number };
export type IsWanted = (spot: Spot) => boolean;

export const BODY_RADIUS = 0.18;
export const EYE_HEIGHT = 1.6;
export const HEAD_HEIGHT = 1.8;
export const LONGEST_HOP = 0.05;
const PASSES_PER_HOP = 3;
const HEADINGS = 24;
const GRID_STEPS = 20;
const LOOK_STEP = 0.2;
const LOOK_LIMIT = 15;
const anywhere: IsWanted = () => true;

export function findBarriers(plan: Plan): Barrier[] {
  return plan.walls.flatMap((wall) =>
    wallPieces(wall)
      .filter(({ bottom }) => bottom < HEAD_HEIGHT)
      .map(({ from, to }) => ({
        start: pointOnWall(wall, from),
        end: pointOnWall(wall, to),
        length: to - from,
        halfThickness: wall.thickness / 2,
      })),
  );
}

export function barrierBox({ start, end, length, halfThickness }: Barrier): Box {
  const along = { x: (end.x - start.x) / length, z: (end.z - start.z) / length };
  return { at: spotBetween(start, end, 0.5), along, width: length, depth: halfThickness * 2 };
}

export function barrierOf({ at, along, width, depth }: Box): Barrier {
  return {
    start: away(at, along, -width / 2),
    end: away(at, along, width / 2),
    length: width,
    halfThickness: depth / 2,
  };
}

export function step(from: Spot, move: Spot, barriers: Barrier[]): Spot {
  const hops = Math.max(1, Math.ceil(Math.hypot(move.x, move.z) / LONGEST_HOP));
  let at = from;
  for (let hop = 0; hop < hops; hop++) {
    at = settle({ x: at.x + move.x / hops, z: at.z + move.z / hops }, barriers);
  }
  return at;
}

function settle(spot: Spot, barriers: Barrier[]): Spot {
  let settled = spot;
  for (let pass = 0; pass < PASSES_PER_HOP; pass++) {
    const before = settled;
    for (const barrier of barriers) {
      settled = pushOut(settled, barrier);
    }
    if (settled === before) {
      return settled;
    }
  }
  return settled;
}

function pushOut(spot: Spot, barrier: Barrier): Spot {
  const { start, end, length, halfThickness } = barrier;
  const unit = { x: (end.x - start.x) / length, z: (end.z - start.z) / length };
  const along = (spot.x - start.x) * unit.x + (spot.z - start.z) * unit.z;
  const across = -(spot.x - start.x) * unit.z + (spot.z - start.z) * unit.x;
  const nearAlong = clamp(along, 0, length);
  const nearAcross = clamp(across, -halfThickness, halfThickness);
  const beyondEnd = along - nearAlong;
  const beyondFace = across - nearAcross;
  if (Math.abs(beyondEnd) >= BODY_RADIUS || Math.abs(beyondFace) >= BODY_RADIUS) {
    return spot;
  }
  const gap = Math.hypot(beyondEnd, beyondFace);
  if (gap >= BODY_RADIUS) {
    return spot;
  }

  const outward =
    gap > 0
      ? {
          along: nearAlong + (beyondEnd / gap) * BODY_RADIUS,
          across: nearAcross + (beyondFace / gap) * BODY_RADIUS,
        }
      : { along, across: (across < 0 ? -1 : 1) * (halfThickness + BODY_RADIUS) };
  return {
    x: start.x + unit.x * outward.along - unit.z * outward.across,
    z: start.z + unit.z * outward.along + unit.x * outward.across,
  };
}

export function findStart(plan: Plan, barriers: Barrier[]): { at: Spot; heading: number } {
  const [largestRoom] = plan.rooms
    .filter(({ kind }) => kind !== "outdoor")
    .toSorted((first, second) => second.area - first.area);
  const at = largestRoom
    ? (mostOpenSpot(largestRoom.corners, plan, barriers) ?? itemAt(largestRoom.corners, 0))
    : { x: 0, z: 0 };
  return { at, heading: findLongestView(at, barriers) };
}

export function findLongestView(at: Spot, barriers: Barrier[], isInView = anywhere): number {
  let bestHeading = 0;
  let longest = -1;
  for (let turn = 0; turn < HEADINGS; turn++) {
    const heading = (turn / HEADINGS) * Math.PI * 2;
    const reach = clearDistance(at, forward(heading), barriers, isInView);
    if (reach > longest) {
      longest = reach;
      bestHeading = heading;
    }
  }
  return bestHeading;
}

export function mostOpenSpot(
  corners: Spot[],
  plan: Plan,
  barriers: Barrier[],
  canStand: IsWanted = anywhere,
): Spot | null {
  const boxes = barriers.map((barrier) => barrierBox(barrier));
  let best: Spot | null = null;
  let bestGap = -1;
  for (const spot of gridOver(corners)) {
    if (!isInside(spot, corners) || !canStand(spot)) {
      continue;
    }
    const gapToBoxes = nearestGap(boxes, bestGap, (box) => distanceToBox(spot, box));
    const gap = Math.min(
      gapToBoxes,
      nearestGap(plan.walls, bestGap, (wall) => distanceToWall(spot, wall)),
    );
    if (gap > bestGap) {
      best = spot;
      bestGap = gap;
    }
  }
  return best;
}

function nearestGap<Thing>(things: Thing[], beaten: number, gapTo: (thing: Thing) => number): number {
  let nearest = Infinity;
  for (const thing of things) {
    nearest = Math.min(nearest, gapTo(thing));
    if (nearest <= beaten) {
      return nearest;
    }
  }
  return nearest;
}

function gridOver(corners: Spot[]): Spot[] {
  const { left, right, top, bottom } = boundsOf(corners);
  const steps = Array.from({ length: GRID_STEPS - 1 }, (_, index) => index + 1);
  return steps.flatMap((across) =>
    steps.map((down) => ({
      x: left + ((right - left) * across) / GRID_STEPS,
      z: top + ((bottom - top) * down) / GRID_STEPS,
    })),
  );
}

export function isClear(spot: Spot, barriers: Barrier[], leeway = 0): boolean {
  return barriers.every((barrier) => {
    const pushed = pushOut(spot, barrier);
    return pushed === spot || distance(spot, pushed) <= leeway;
  });
}

export function forward(heading: number): Spot {
  return { x: -Math.sin(heading), z: -Math.cos(heading) };
}

function clearDistance(from: Spot, way: Spot, barriers: Barrier[], isInView: IsWanted): number {
  for (let reach = LOOK_STEP; reach < LOOK_LIMIT; reach += LOOK_STEP) {
    const spot = { x: from.x + way.x * reach, z: from.z + way.z * reach };
    if (!isInView(spot) || !isClear(spot, barriers)) {
      return reach;
    }
  }
  return 0;
}
