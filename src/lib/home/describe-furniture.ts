import { floorToArrange } from "../house/floor-to-arrange.ts";
import type { Level } from "../house/level.ts";
import { roomAt } from "../house/room-at.ts";
import { facing, footprint } from "../plan/box.ts";
import { asShown, misplacedOn } from "../plan/furniture/arrange.ts";
import type { Backsplash } from "../plan/furniture/backsplashes.ts";
import { countertopOf } from "../plan/furniture/countertops.ts";
import { nameOf } from "../plan/furniture/describe-arranging.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Units } from "../plan/units.ts";
import type { Home } from "./home.ts";
import { roomIdsOf } from "./room-ids.ts";
import { tidyingFor } from "./tidy-piece.ts";
import { shorten } from "./tidy.ts";
import { describeWhere } from "./where-in-room.ts";
import type { Compass } from "./where-in-room.ts";

export type PieceDescription = {
  id: string;
  name: string;
  room: string | null;
  where: string;
  at: Spot;
  angle: number;
  faces: string;
  width: number;
  depth: number;
  height: number;
  bottom: number;
  isInBadPlace: boolean;
  backsplash?: Backsplash;
};

export function describeFurniture({ house }: Home, level: Level, way: Compass, units: Units): PieceDescription[] {
  const floor = floorToArrange(house, level);
  const misplaced = misplacedOn(floor);
  const ids = roomIdsOf(level.placed.rooms);
  return floor.onShow.pieces.map((piece) => {
    const shown = asShown(piece, floor);
    const backsplash = countertopOf(shown)?.backsplash;
    const { tidyPlace, tidyLength } = tidyingFor(piece);
    const index = roomAt(level, shown.at, null) ?? -1;
    const room = level.placed.rooms[index] ?? null;
    return {
      id: piece.id,
      name: shorten(nameOf(piece, units)),
      room: ids[index] ?? null,
      where: describeWhere(footprint(shown), { level, room }, way),
      ...tidyPlace(shown),
      faces: way(facing(shown.angle)),
      width: tidyLength(shown.width),
      depth: tidyLength(shown.depth),
      height: tidyLength(shown.height),
      bottom: tidyLength(shown.bottom),
      isInBadPlace: misplaced.has(piece.id),
      ...(backsplash && { backsplash }),
    };
  });
}
