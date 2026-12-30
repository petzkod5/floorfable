import type { ArrangedPiece } from "../../arrangement.ts";
import { facing, overlaps } from "../box.ts";
import type { Box } from "../box.ts";
import { crossBox } from "../first-wall.ts";
import type { Segment } from "../geometry.ts";
import { away } from "../path.ts";
import { hangsOnWall } from "./appliances.ts";
import { hangs, leavesRoomBelow } from "./cabinets.ts";
import type { Standing } from "./catalog.ts";
import { heightsTakenBy, isLevelWith, spaceTakenBy } from "./footing.ts";
import type { WallPart } from "./footing.ts";

export type BadHanging = "wall" | "no-wall";
type Backing = { from: number; to: number; bottom: number; top: number };

const INTO_THE_WALL = 0.04;
const SEAM = 0.02;

export function isHanging(piece: ArrangedPiece): boolean {
  return (piece.kind === "cabinet" && hangs(piece.type)) || isHangingAppliance(piece);
}

export function isWallCabinet(piece: ArrangedPiece): boolean {
  return piece.kind === "cabinet" && leavesRoomBelow(piece.type);
}

export function isHangingAppliance(piece: ArrangedPiece): boolean {
  return piece.kind === "appliance" && hangsOnWall(piece.type);
}

export function badHangingOf(piece: Standing, wallParts: WallPart[]): BadHanging | null {
  const space = spaceTakenBy(piece);
  const heights = heightsTakenBy(piece);
  if (wallParts.some((part) => isLevelWith(part, heights) && overlaps(space, part.box))) {
    return "wall";
  }
  const behind = backingOf(lineBehind(piece, space), wallParts);
  const levels = [heights, ...behind]
    .flatMap(({ bottom, top }) => [bottom, top])
    .filter((level) => level >= heights.bottom && level <= heights.top)
    .toSorted((one, other) => one - other);
  const isBacked = levels
    .slice(1)
    .every((top, index) =>
      reachesAcross(behind.filter((part) => part.bottom <= (levels[index] ?? top) && part.top >= top)),
    );
  return isBacked ? null : "no-wall";
}

function lineBehind({ at, angle, depth }: Standing, { along, width }: Box): Segment {
  const back = away(at, facing(angle), -(depth / 2 + INTO_THE_WALL));
  return { start: away(back, along, -width / 2), end: away(back, along, width / 2) };
}

function backingOf(line: Segment, wallParts: WallPart[]): Backing[] {
  return wallParts
    .filter(({ isSolid }) => isSolid)
    .flatMap(({ box, bottom, top }) => {
      const crossing = crossBox(line, box);
      return crossing && crossing.from < 1 && crossing.to > 0
        ? [{ from: crossing.from, to: crossing.to, bottom, top }]
        : [];
    });
}

function reachesAcross(parts: Backing[]): boolean {
  let reached = 0;
  for (const { from, to } of parts.toSorted((one, other) => one.from - other.from)) {
    if (from > reached + SEAM) {
      return false;
    }
    reached = Math.max(reached, to);
  }
  return reached >= 1 - SEAM;
}
