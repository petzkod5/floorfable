import type { Spot } from "../plan/geometry.ts";
import { centroidOf, distance, edgesOf, polygonArea, spotBetween } from "../plan/geometry.ts";
import type { Room } from "../plan/model.ts";
import type { RoomKind } from "../plan/schema.ts";
import { distanceToWall } from "../plan/walls.ts";
import { cutOut, mayTouch, triangulate } from "./cut.ts";
import type { Level } from "./level.ts";
import { isOpenBelow } from "./level.ts";
import { cornersOfSlab } from "./shell.ts";

export type FloorPiece = { name: string; kind: RoomKind; room: number; outlines: Spot[][] };

const LEAST_OVERLAP = 0.01;
const BESIDE_OUTER_WALL = 0.1;
const LOOK_EVERY = 0.1;
const MOSTLY_OPEN = 0.25;

export function floorPieces(
  { placed, cover, base }: Pick<Level, "placed" | "cover" | "base">,
  holes: Spot[][],
): FloorPiece[] {
  const { rooms, walls } = placed;
  const outerWalls = walls.filter(({ exterior }) => exterior);
  const isUnderOuterWall = (piece: Spot[]): boolean => {
    const middle = centroidOf(piece);
    return outerWalls.some((wall) => distanceToWall(middle, wall) < wall.thickness / 2 + BESIDE_OUTER_WALL);
  };
  const bare = cover
    .flatMap((slab) =>
      cutOut(
        cornersOfSlab(slab),
        rooms.flatMap(({ corners }) => triangulate(corners)),
      ),
    )
    .filter((piece) => !isUnderOuterWall(piece));
  const indoors = rooms.filter(({ kind }) => kind !== "outdoor");
  const outlinesByRoom = new Map(rooms.map((room) => [room, withoutSmallerRooms(room, rooms)]));
  const swallowed = rooms.filter((room) => isMostlyOpen(outlinesByRoom.get(room) ?? [], holes));
  const left = swallowed.flatMap((room) => (outlinesByRoom.get(room) ?? []).flatMap((piece) => cutOut(piece, holes)));
  const hosts = indoors.filter((room) => !swallowed.includes(room));
  const fillers = [...bare, ...left].map((piece) => ({ piece, room: nearestRoom(centroidOf(piece), hosts) }));
  return rooms
    .filter((room) => base === 0 || !isOpenBelow(room))
    .map((room) => ({
      name: room.name,
      kind: room.kind,
      room: rooms.indexOf(room),
      outlines: [
        ...(swallowed.includes(room) ? [] : (outlinesByRoom.get(room) ?? [])),
        ...fillers.filter((filler) => filler.room === room).map(({ piece }) => piece),
      ],
    }));
}

function isMostlyOpen(outlines: Spot[][], holes: Spot[][]): boolean {
  const left = outlines.flatMap((outline) => cutOut(outline, holes));
  return holes.length > 0 && areaOf(left) < areaOf(outlines) * MOSTLY_OPEN;
}

function areaOf(outlines: Spot[][]): number {
  return outlines.reduce((sum, outline) => sum + polygonArea(outline), 0);
}

function withoutSmallerRooms(room: Room, rooms: Room[]): Spot[][] {
  const index = rooms.indexOf(room);
  const over = rooms.filter(
    (other, at) => other !== room && (other.area < room.area || (other.area === room.area && at < index)),
  );
  const shared = over.flatMap(({ corners }) =>
    mayTouch(room.corners, corners)
      ? triangulate(corners).filter((part) => sharedArea(room, part) > LEAST_OVERLAP)
      : [],
  );
  return cutOut(room.corners, shared);
}

function sharedArea({ corners }: Room, part: Spot[]): number {
  const left = cutOut(corners, [part]).reduce((sum, piece) => sum + polygonArea(piece), 0);
  return polygonArea(corners) - left;
}

function nearestRoom(spot: Spot, rooms: Room[]): Room | undefined {
  const [nearest] = rooms
    .map((room) => ({ room, gap: distanceToOutline(spot, room.corners) }))
    .toSorted((first, second) => first.gap - second.gap);
  return nearest?.room;
}

function distanceToOutline(spot: Spot, corners: Spot[]): number {
  return Math.min(
    ...edgesOf(corners).flatMap(({ start, end }) => {
      const looks = Math.ceil(distance(start, end) / LOOK_EVERY);
      return Array.from({ length: looks + 1 }, (_, look) => distance(spot, spotBetween(start, end, look / looks)));
    }),
  );
}
