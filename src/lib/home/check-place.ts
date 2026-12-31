import type { ArrangedPiece } from "../arrangement.ts";
import type { Level } from "../house/level.ts";
import { footprint, isBoxInside, outlineOf, overlaps } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import { asShown, checkerFor } from "../plan/furniture/arrange.ts";
import type { FloorToArrange, Place } from "../plan/furniture/arrange.ts";
import { blocksTheWay } from "../plan/furniture/catalog.ts";
import { doorClearance } from "../plan/furniture/room-to-furnish.ts";
import { waysThrough } from "../plan/furniture/ways-through.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Room } from "../plan/model.ts";

export type PlaceToCheck = { level: Level; floor: FloorToArrange; room: Room; piece: ArrangedPiece };
export type FreePlace = { at: Spot; angle: number; box: Box };

const OVER_THE_EDGE = 0.1;

export function checkerOf({ level, floor, room, piece }: PlaceToCheck): (place: Place) => FreePlace | null {
  const size = asShown(piece, floor);
  const refusalAt = checkerFor(floor, piece);
  const outline = outlineOf(room.corners);
  const clearance = doorClearance(room) * 2;
  const ways = waysThrough(level.placed).map((way) => ({ ...way, depth: way.depth + clearance }));
  const isClearOfDoors = (box: Box): boolean => !blocksTheWay(size) || !ways.some((way) => overlaps(way, box));
  function check({ at, angle }: Place): FreePlace | null {
    const box = footprint({ ...size, at, angle: (angle * Math.PI) / 180 });
    const inner = { ...box, width: withoutEdge(box.width), depth: withoutEdge(box.depth) };
    const isFree =
      isBoxInside(inner, outline) && isClearOfDoors(box) && refusalAt({ at, angle: (angle * Math.PI) / 180 }) === null;
    return isFree ? { at, angle, box } : null;
  }
  return check;
}

function withoutEdge(side: number): number {
  return Math.max(side - OVER_THE_EDGE * 2, side / 2);
}
