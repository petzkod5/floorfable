import { frontDoorOf } from "../house/front-door.ts";
import type { Level } from "../house/level.ts";
import { boundsOf, centroidOf } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Room } from "../plan/model.ts";
import { outwardFrom } from "../plan/paint/stretches.ts";
import { sidesOfFrame } from "../plan/paint/surface-rooms.ts";
import type { FrameSide } from "../plan/paint/surface-rooms.ts";
import type { OpeningKind, RoomKind } from "../plan/schema.ts";
import { pointOnWall } from "../plan/walls.ts";
import { roomIdsOf } from "./room-ids.ts";
import { round, roundSpot, shorten } from "./tidy.ts";
import type { Compass } from "./where-in-room.ts";

export type RoomSummary = { id: string; name: string; kind: RoomKind; area: number };
export type RoomDescription = RoomSummary & { width: number; depth: number; middle: Spot; corners: Spot[] };
export type OpeningDescription = {
  kind: OpeningKind;
  room: string | null;
  wall: string;
  at: Spot;
  width: number;
  leadsTo: string;
  isFrontDoor?: true;
};

export function describeRoomIn({ placed }: Level, index: number): RoomDescription | null {
  const room = placed.rooms[index];
  if (!room) {
    return null;
  }
  const { left, right, top, bottom } = boundsOf(room.corners);
  return {
    ...summarizeRoom(room, roomIdsOf(placed.rooms)[index] ?? ""),
    width: round(right - left),
    depth: round(bottom - top),
    middle: roundSpot(centroidOf(room.corners)),
    corners: room.corners.map((corner) => roundSpot(corner)),
  };
}

export function summarizeRoom({ name, kind, area }: Room, id: string): RoomSummary {
  return { id, name: shorten(name), kind, area: round(area) };
}

export function describeOpenings(level: Level, way: Compass): OpeningDescription[] {
  const { placed } = level;
  const ids = roomIdsOf(placed.rooms);
  const front = frontDoorOf(level)?.opening;
  return placed.walls.flatMap((wall) =>
    wall.openings.flatMap((opening) =>
      bothSides(sidesOfFrame(wall, opening, placed), placed.rooms).map(({ room, beyond, side }) => {
        const outward = outwardFrom({ wall, side });
        return {
          kind: opening.kind,
          room: ids[room ?? -1] ?? null,
          wall: way({ x: -outward.x, z: -outward.z }),
          at: roundSpot(pointOnWall(wall, (opening.from + opening.to) / 2)),
          width: round(opening.to - opening.from),
          leadsTo: beyond ? (ids[placed.rooms.indexOf(beyond)] ?? "outside") : "outside",
          ...(opening === front && { isFrontDoor: true }),
        };
      }),
    ),
  );
}

function bothSides(sides: FrameSide[], rooms: Room[]): FrameSide[] {
  const outdoors = sides.flatMap(({ room, beyond, side }): FrameSide[] =>
    beyond?.kind === "outdoor"
      ? [{ room: rooms.indexOf(beyond), beyond: rooms[room ?? -1] ?? null, side: side === 1 ? -1 : 1 }]
      : [],
  );
  return [...sides, ...outdoors];
}
