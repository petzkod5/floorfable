import type { Box } from "../plan/box.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Wall } from "../plan/model.ts";
import { away } from "../plan/path.ts";
import { reachAlong } from "./around-walls.ts";
import type { Divider } from "./around-walls.ts";
import { closedSides, sidesOf, wallsBeside } from "./beside-lane.ts";
import { INTO_WALL } from "./fit-stairs.ts";
import { isHalfLanding, isLanding, partOf } from "./ramps.ts";
import type { Ramp } from "./ramps.ts";

type Cover = { from: number; to: number };

const BOARD = 0.015;
const ABOVE_LANDING = 0.1;
const ABOVE_SLOPE = 0.26;
const BESIDE = 0.02;
const LONGEST_REST = 0.8;

export function skirtingOf(ramps: Ramp[], walls: Wall[]): Divider[] {
  return ramps.flatMap((ramp, index) => {
    if (isLanding(ramp)) {
      const sides = closedSides(ramp, ramps[index - 1], ramps[index + 1]);
      return sides
        .filter((side) => wallsBeside({ ...side, most: BESIDE }, walls).length > 0)
        .map(({ box, way }) => landingBoard(box, way, ramp.high));
    }
    const hasOtherLane = isHalfLanding(ramps, index - 1) || isHalfLanding(ramps, index + 1);
    return sidesOf(ramp.box).flatMap((way) => {
      const cover = coverOf(ramp.box, way, walls) ?? (hasOtherLane ? { from: 0, to: 1 } : null);
      return cover ? slopedBoards(ramp, way, cover) : [];
    });
  });
}

function coverOf(box: Box, way: Spot, walls: Wall[]): Cover | null {
  const reaches = wallsBeside({ box, way, most: BESIDE }, walls).map(({ wall }) => reachAlong(box, wall));
  if (reaches.length === 0) {
    return null;
  }
  const from = Math.min(...reaches.map((reach) => reach.from));
  const to = Math.max(...reaches.map((reach) => reach.to));
  return {
    from: from * box.width < LONGEST_REST ? 0 : from,
    to: (1 - to) * box.width < LONGEST_REST ? 1 : to,
  };
}

function slopedBoards({ box, low, high }: Ramp, way: Spot, { from, to }: Cover): Divider[] {
  const slopeAt = (share: number): number => low + (high - low) * share;
  const bend = 1 - (ABOVE_SLOPE - ABOVE_LANDING) / (high - low);
  const board = againstWall(box, way);
  const heightsAt = (share: number): Divider["atStart"] => ({
    bottom: slopeAt(share),
    top: Math.min(slopeAt(share) + ABOVE_SLOPE, high + ABOVE_LANDING),
  });
  return [
    { from, to: Math.min(bend, to) },
    { from: Math.max(bend, from), to },
  ]
    .filter((part) => part.to > part.from)
    .map((part) => ({
      box: partOf(board, part.from, part.to),
      atStart: heightsAt(part.from),
      atEnd: heightsAt(part.to),
    }));
}

function landingBoard(box: Box, way: Spot, height: number): Divider {
  const isAcross = Math.abs(way.x * box.along.x + way.z * box.along.z) > BESIDE;
  const turned = isAcross
    ? { at: box.at, along: { x: -box.along.z, z: box.along.x }, width: box.depth, depth: box.width }
    : box;
  const heights = { bottom: height, top: height + ABOVE_LANDING };
  return { box: againstWall(turned, way), atStart: heights, atEnd: heights };
}

function againstWall(box: Box, way: Spot): Box {
  return { ...box, at: away(box.at, way, (box.depth - BOARD) / 2 - INTO_WALL), depth: BOARD };
}
