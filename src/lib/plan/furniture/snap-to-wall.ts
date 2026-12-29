import type { ArrangedPiece } from "../../arrangement.ts";
import { distanceToBox } from "../box.ts";
import type { Box } from "../box.ts";
import { dot } from "../first-wall.ts";
import { distance } from "../geometry.ts";
import { away } from "../path.ts";
import { asShown } from "./arrange.ts";
import type { FloorToArrange, Place } from "./arrange.ts";
import { linesUpByItself } from "./cabinet-joints.ts";
import { isHanging } from "./hanging.ts";
import { gapToWall } from "./poses.ts";

type Near = { gap: number; pastEnd: number; place: Place };

const NEAR = 0.5;
const NEAR_FOR_ROWS = 0.3;
const NEAR_TO_HANG = 1;
const KEEPS_FACING = 0.15;
const SAME_WAY = 0.9999;

export function snapToWall(floor: FloorToArrange, piece: ArrangedPiece, place: Place): Place {
  const shown = asShown(piece, floor);
  const halfDepth = shown.depth / 2;
  const { walls, wallParts } = floor.footing;
  const choices = isHanging(piece) ? wallParts.map(({ box }) => box) : walls;
  const reach = reachOf(piece);
  const costOf = ({ gap, pastEnd, place: { at, angle } }: Near): number =>
    linesUpByItself(piece)
      ? distance(at, place.at) + pastEnd - (isSameWay(angle, place.angle) ? KEEPS_FACING : 0)
      : gap;
  let best: Near | null = null;
  for (const wall of choices) {
    const gap = distanceToBox(place.at, wall);
    if (gap < halfDepth + reach) {
      const near = {
        gap,
        pastEnd: distancePastEnd(place, wall),
        place: backAgainst(wall, halfDepth + gapToWall(shown), place),
      };
      best = best === null || costOf(near) < costOf(best) ? near : best;
    }
  }
  return best?.place ?? place;
}

function reachOf(piece: ArrangedPiece): number {
  if (isHanging(piece)) {
    return NEAR_TO_HANG;
  }
  return linesUpByItself(piece) ? NEAR_FOR_ROWS : NEAR;
}

export function isSameWay(first: number, second: number): boolean {
  return Math.cos(first - second) > SAME_WAY;
}

function distancePastEnd({ at }: Place, { at: middle, along, width }: Box): number {
  return Math.max(0, Math.abs(dot({ x: at.x - middle.x, z: at.z - middle.z }, along)) - width / 2);
}

function backAgainst({ at: middle, along, depth }: Box, toMiddle: number, { at }: Place): Place {
  const across = (at.z - middle.z) * along.x - (at.x - middle.x) * along.z;
  const side = across < 0 ? -1 : 1;
  const inward = { x: -along.z * side, z: along.x * side };
  const out = depth / 2 + toMiddle - Math.abs(across);
  return { at: away(at, inward, out), angle: Math.atan2(inward.x, inward.z) };
}
