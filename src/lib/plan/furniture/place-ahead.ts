import { distanceToBox, footprint } from "../box.ts";
import type { Box } from "../box.ts";
import { dot, firstWallOn } from "../first-wall.ts";
import type { Spot } from "../geometry.ts";
import { away } from "../path.ts";
import { BODY_RADIUS, forward } from "../walk.ts";
import type { Place } from "./arrange.ts";
import { isRug } from "./catalog.ts";
import type { ShownPiece } from "./catalog.ts";
import { FINGER_WIDTH } from "./poses.ts";

export type Gaze = { person: Spot; eye: number; heading: number; pitch: number };
type Size = Pick<ShownPiece, "width" | "depth">;

const FARTHEST = 6;

export function placeAhead(
  { person, eye, heading, pitch }: Gaze,
  walls: Box[],
  piece: Size & { angle: number },
): Place {
  const { angle } = piece;
  const reach = pitch < 0 ? Math.min(eye / Math.tan(-pitch), FARTHEST) : FARTHEST;
  const aim = away(person, forward(heading), reach);
  const wall = firstWallOn({ start: person, end: aim }, walls);
  if (!wall) {
    return { at: aim, angle };
  }
  const half = reachToward(wall.normal, { ...piece, at: aim });
  return { at: away(wall.point, wall.normal, half + FINGER_WIDTH), angle };
}

export function isStandingIn(person: Spot, piece: ShownPiece): boolean {
  return !isRug(piece) && distanceToBox(person, footprint(piece)) < BODY_RADIUS;
}

function reachToward(normal: Spot, piece: Size & Place): number {
  const { along, width, depth } = footprint(piece);
  const across = { x: -along.z, z: along.x };
  return (width * Math.abs(dot(along, normal)) + depth * Math.abs(dot(across, normal))) / 2;
}
