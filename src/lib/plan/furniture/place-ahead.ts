import { distanceToBox, footprint } from "../box.ts";
import type { Box } from "../box.ts";
import { dot, firstWallOn } from "../first-wall.ts";
import { distance } from "../geometry.ts";
import type { Spot } from "../geometry.ts";
import { away } from "../path.ts";
import { BODY_RADIUS, forward } from "../walk.ts";
import { WALL_HEIGHT } from "../walls.ts";
import type { Place } from "./arrange.ts";
import { blocksTheWay } from "./catalog.ts";
import type { ShownPiece } from "./catalog.ts";
import type { WallPart } from "./footing.ts";
import { FINGER_WIDTH } from "./poses.ts";

export type Gaze = { person: Spot; eye: number; heading: number; pitch: number };
type Size = Pick<ShownPiece, "width" | "depth">;

const FARTHEST = 6;

export function placeAhead(gaze: Gaze, walls: Box[], piece: Size & { angle: number }): Place {
  const { angle } = piece;
  const aim = aimOf(gaze);
  const wall = firstWallOn({ start: gaze.person, end: aim }, walls);
  if (!wall) {
    return { at: aim, angle };
  }
  const half = reachToward(wall.normal, { ...piece, at: aim });
  return { at: away(wall.point, wall.normal, half + FINGER_WIDTH), angle };
}

export function hangAhead(
  gaze: Gaze,
  wallParts: WallPart[],
  { depth, angle }: Pick<Size, "depth"> & { angle: number },
): Place {
  const line = { start: gaze.person, end: aimOf(gaze) };
  const isLookedAt = ({ box, bottom, top }: WallPart): boolean => {
    const hit = firstWallOn(line, [box]);
    const height = hit ? gaze.eye + Math.tan(gaze.pitch) * distance(gaze.person, hit.point) : -Infinity;
    return height >= bottom && (height <= top || top === WALL_HEIGHT);
  };
  const wall = firstWallOn(
    line,
    wallParts.filter((part) => isLookedAt(part)).map(({ box }) => box),
  );
  return wall
    ? {
        at: away(wall.point, wall.normal, depth / 2 + FINGER_WIDTH),
        angle: Math.atan2(wall.normal.x, wall.normal.z),
      }
    : { at: line.end, angle };
}

function aimOf({ person, eye, heading, pitch }: Gaze): Spot {
  const reach = pitch < 0 ? Math.min(eye / Math.tan(-pitch), FARTHEST) : FARTHEST;
  return away(person, forward(heading), reach);
}

export function isStandingIn(person: Spot, piece: ShownPiece): boolean {
  return blocksTheWay(piece) && distanceToBox(person, footprint(piece)) < BODY_RADIUS;
}

function reachToward(normal: Spot, piece: Size & Place): number {
  const { along, width, depth } = footprint(piece);
  const across = { x: -along.z, z: along.x };
  return (width * Math.abs(dot(along, normal)) + depth * Math.abs(dot(across, normal))) / 2;
}
