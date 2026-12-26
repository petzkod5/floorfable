import type { Plan, Room } from "../model.ts";
import { ceilingOf } from "./ceilings.ts";
import { onStorey } from "./coats.ts";
import type { PaintTarget } from "./coats.ts";
import { framesIn } from "./frames.ts";
import { edgesOfCeiling, edgesOfFrame, edgesOfWall } from "./surface-edges.ts";
import type { Edge } from "./surface-edges.ts";
import { bearingOf, describeFrame, describeWall, tellApart } from "./surface-names.ts";
import { roomsBehind, roomsBefore, sidesOfFrame } from "./surface-rooms.ts";
import type { FrameSide } from "./surface-rooms.ts";
import { findSurfaces } from "./surfaces.ts";

export type NamedSurface = { name: string; target: PaintTarget; edges: Edge[] };
export type PaintableRoom = { index: number | null; name: string; surfaces: NamedSurface[] };
type Placed = NamedSurface & { bearing: number };
export type InRoom = Placed & { room: number | null };

const ELSEWHERE = "Between the rooms";

export function paintableRooms(plan: Plan, storey: number, facing: number, doors: InRoom[] = []): PaintableRoom[] {
  const walls = wallsByRoom(plan);
  const frames = framesByRoom(plan);
  const surfacesIn = (index: number | null, room: Room | null): NamedSurface[] => {
    const here = (all: InRoom[]): Placed[] =>
      all.filter((one) => one.room === index).toSorted((first, second) => first.bearing - second.bearing);
    const named = [
      ...tellApart(here(walls), facing).map((wall) => withRoomName(wall, room)),
      ...(room ? ceilingIn(room) : []),
      ...tellApart(here(frames), facing),
      ...tellApart(here(doors), facing),
    ];
    return named.map(({ name, target, edges }) => ({ name, target: onStorey(target, storey), edges }));
  };
  return [
    ...plan.rooms.map((room, index) => ({
      index,
      name: room.name,
      surfaces: isIndoors(room) ? surfacesIn(index, room) : [],
    })),
    { index: null, name: ELSEWHERE, surfaces: surfacesIn(null, null) },
  ].filter(({ surfaces }) => surfaces.length > 0);
}

function wallsByRoom(plan: Plan): InRoom[] {
  return findSurfaces(plan).flatMap(({ stretches, ...target }) => {
    const behind = roomsBehind(stretches, plan);
    const wall = { target, edges: edgesOfWall(stretches, plan.walls), bearing: bearingOf(stretches) };
    return roomsBefore(stretches, plan).map((room) => ({
      ...wall,
      name: describeWall(stretches, behind, plan.rooms[room ?? -1]),
      room,
    }));
  });
}

function framesByRoom(plan: Plan): InRoom[] {
  return plan.walls.flatMap((wall) =>
    framesIn(wall).flatMap(({ opening, ...target }) => {
      const edges = edgesOfFrame(wall, opening);
      const place = ({ room, beyond, side }: FrameSide): InRoom => ({
        name: describeFrame(target.name, opening.kind, beyond),
        target,
        edges,
        bearing: bearingOf([{ wall, side }]),
        room,
      });
      return sidesOfFrame(wall, opening, plan).map((side) => place(side));
    }),
  );
}

function ceilingIn(room: Room): NamedSurface[] {
  return [{ name: "Ceiling", target: ceilingOf(room), edges: edgesOfCeiling(room.corners) }];
}

function withRoomName(wall: NamedSurface, room: Room | null): NamedSurface {
  const { target, name } = wall;
  return room
    ? { ...wall, target: { ...target, name: `${room.name} ${name.charAt(0).toLowerCase()}${name.slice(1)}` } }
    : wall;
}

function isIndoors({ kind }: Room): boolean {
  return kind !== "outdoor";
}
