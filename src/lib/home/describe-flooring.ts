import { roomsUnder } from "../draw/rooms-under.ts";
import { areasOn } from "../house/areas-on.ts";
import { hasFloorToLay } from "../house/level.ts";
import type { Level } from "../house/level.ts";
import { floorFor } from "../materials.ts";
import { finishName } from "../plan/flooring/floor-colors.ts";
import { finishAt, floorPlaceOf } from "../plan/flooring/flooring.ts";
import type { Finish } from "../plan/flooring/flooring.ts";
import { polygonArea } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Home } from "./home.ts";
import { roomIdsOf } from "./room-ids.ts";
import { round, roundSpot } from "./tidy.ts";

export type WithFlooring = { flooring?: string };
export type AreaDescription = {
  id: string;
  flooring: string;
  rooms: string[];
  size: number;
  corners: Spot[];
};

export function describeFlooring({ flooring }: Home, { plan, storey }: Level, index: number): WithFlooring {
  const room = plan.rooms[index];
  if (!room || !hasFloorToLay(room)) {
    return {};
  }
  const finish = finishAt(flooring, floorPlaceOf(room, storey));
  return { flooring: finish ? writeFinish(finish) : `usual ${floorFor(room.kind)}` };
}

export function countAreas({ flooring }: Home, level: Level): number {
  return areasOn(level, flooring).length;
}

export function describeAreas({ flooring }: Home, level: Level): AreaDescription[] {
  const { rooms } = level.placed;
  const ids = roomIdsOf(rooms);
  return areasOn(level, flooring).map((area) => ({
    id: area.id,
    flooring: writeFinish(area),
    rooms: roomsUnder(area.corners, rooms).flatMap((index) => ids[index] ?? []),
    size: round(polygonArea(area.corners)),
    corners: area.corners.map((corner) => roundSpot(corner)),
  }));
}

function writeFinish(finish: Finish): string {
  return `${finishName(finish)} ${finish.color}`;
}
