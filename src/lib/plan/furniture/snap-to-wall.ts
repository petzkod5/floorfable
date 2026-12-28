import type { ArrangedPiece } from "../../arrangement.ts";
import { distanceToBox } from "../box.ts";
import type { Box } from "../box.ts";
import { away } from "../path.ts";
import { asShown } from "./arrange.ts";
import type { FloorToArrange, Place } from "./arrange.ts";
import { isHanging } from "./hanging.ts";
import { FINGER_WIDTH } from "./poses.ts";

const NEAR = 0.5;
const NEAR_TO_HANG = 1;

export function snapToWall(floor: FloorToArrange, piece: ArrangedPiece, place: Place): Place {
  const halfDepth = asShown(piece, floor).depth / 2;
  let nearest: Box | null = null;
  const { walls, wallParts } = floor.footing;
  const [near, choices] = isHanging(piece) ? [NEAR_TO_HANG, wallParts.map(({ box }) => box)] : [NEAR, walls];
  let nearestGap = halfDepth + near;
  for (const wall of choices) {
    const gap = distanceToBox(place.at, wall);
    if (gap < nearestGap) {
      nearest = wall;
      nearestGap = gap;
    }
  }
  return nearest ? backAgainst(nearest, halfDepth, place) : place;
}

function backAgainst({ at: middle, along, depth }: Box, halfDepth: number, { at }: Place): Place {
  const across = (at.z - middle.z) * along.x - (at.x - middle.x) * along.z;
  const side = across < 0 ? -1 : 1;
  const inward = { x: -along.z * side, z: along.x * side };
  const out = depth / 2 + FINGER_WIDTH + halfDepth - Math.abs(across);
  return { at: away(at, inward, out), angle: Math.atan2(inward.x, inward.z) };
}
