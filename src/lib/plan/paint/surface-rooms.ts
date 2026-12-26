import { isInside } from "../geometry.ts";
import type { Spot } from "../geometry.ts";
import type { Opening, Plan, Room, Wall } from "../model.ts";
import { spotOnFace } from "./stretches.ts";
import type { Side, Stretch } from "./stretches.ts";

export type FrameSide = { room: number | null; beyond: Room | null; side: Side };

const LOOK_DISTANCE = 0.25;
const LOOK_EVERY = 0.25;
const LEAST_LOOKS = 2;
const MOST_NAMED = 2;
const SIDES: Side[] = [1, -1];

export function roomsBefore(stretches: Stretch[], { rooms }: Plan): (number | null)[] {
  const seen = countRooms(stretches, rooms);
  const [main] = seen;
  if (!main) {
    return [null];
  }
  return seen.filter((one) => one === main || one.looks >= LEAST_LOOKS).map(({ room }) => room);
}

export function roomsBehind(stretches: Stretch[], { rooms }: Plan): Room[] {
  const behind = stretches.map((stretch) => ({ ...stretch, side: otherSide(stretch.side) }));
  const seen = countRooms(behind, rooms);
  const looksIndoors = seen.reduce((sum, { looks }) => sum + looks, 0);
  const allLooks = behind.reduce((sum, stretch) => sum + looksAlong(stretch).length, 0);
  return looksIndoors * 2 < allLooks
    ? []
    : seen
        .filter(({ looks }, index) => index === 0 || looks >= LEAST_LOOKS)
        .slice(0, MOST_NAMED)
        .flatMap(({ room }) => rooms[room] ?? []);
}

export function sidesOfFrame(wall: Wall, { from, to }: Opening, { rooms }: Plan): FrameSide[] {
  const sides = SIDES.map((side) => {
    const spot = spotOnFace({ wall, side }, (from + to) / 2, LOOK_DISTANCE);
    return { side, index: rooms.findIndex(({ corners }) => isInside(spot, corners)) };
  });
  const indoors = sides
    .map(({ side, index }, order) => ({
      side,
      room: index,
      beyond: rooms[sides[1 - order]?.index ?? -1] ?? null,
    }))
    .filter(({ room }) => rooms[room] !== undefined && rooms[room].kind !== "outdoor");
  const isWithinOneRoom = indoors.length > 1 && indoors[0]?.room === indoors[1]?.room;
  if (indoors.length === 0) {
    return [{ room: null, beyond: null, side: 1 }];
  }
  return isWithinOneRoom ? indoors.slice(0, 1) : indoors;
}

function countRooms(stretches: Stretch[], rooms: Room[]): { room: number; looks: number }[] {
  const looks = new Map<number, number>();
  for (const spot of stretches.flatMap((stretch) => looksAlong(stretch))) {
    const room = rooms.findIndex(({ kind, corners }) => kind !== "outdoor" && isInside(spot, corners));
    if (room !== -1) {
      looks.set(room, (looks.get(room) ?? 0) + 1);
    }
  }
  return [...looks]
    .map(([room, count]) => ({ room, looks: count }))
    .toSorted((first, second) => second.looks - first.looks);
}

function looksAlong(stretch: Stretch): Spot[] {
  const length = stretch.to - stretch.from;
  const count = Math.max(1, Math.round(length / LOOK_EVERY));
  return Array.from({ length: count }, (_, index) =>
    spotOnFace(stretch, stretch.from + ((index + 0.5) / count) * length, LOOK_DISTANCE),
  );
}

function otherSide(side: Side): Side {
  return side === 1 ? -1 : 1;
}
