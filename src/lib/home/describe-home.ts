import { floorToArrange } from "../house/floor-to-arrange.ts";
import type { Level } from "../house/level.ts";
import type { RoofPlan } from "../house/roof-plan.ts";
import { USUAL_ROOF } from "../house/roof-plan.ts";
import type { Units } from "../plan/units.ts";
import { countAreas, describeAreas, describeFlooring } from "./describe-flooring.ts";
import type { AreaDescription, WithFlooring } from "./describe-flooring.ts";
import { describeFurniture } from "./describe-furniture.ts";
import type { PieceDescription } from "./describe-furniture.ts";
import { describeOpenings, describeRoomIn, summarizeRoom } from "./describe-rooms.ts";
import type { OpeningDescription, RoomDescription, RoomSummary } from "./describe-rooms.ts";
import { describeStairs } from "./describe-stairs.ts";
import type { StairsDescription } from "./describe-stairs.ts";
import { describeWalls } from "./describe-walls.ts";
import type { WallDescription } from "./describe-walls.ts";
import type { Home, OpenHome, View } from "./home.ts";
import { keepSome } from "./keep-some.ts";
import { describePaint } from "./paint-surfaces.ts";
import type { SurfaceDescription } from "./paint-surfaces.ts";
import { roomIdsOf } from "./room-ids.ts";
import { round, shorten } from "./tidy.ts";
import { compassFor } from "./where-in-room.ts";

type FloorSummary = { floor: number; name: string; width: number; depth: number; isEstimated: boolean };
type FloorWithRooms = FloorSummary & {
  rooms: (RoomSummary & WithFlooring)[];
  stairs: StairsDescription[];
  furniture: number;
  flooringAreas: number;
  warnings: string[];
};
type Parts = {
  walls: WallDescription[];
  openings: OpeningDescription[];
  furniture: PieceDescription[];
  surfaces: SurfaceDescription[];
  flooringAreas: AreaDescription[];
  warnings: string[];
  leftOut: string[];
};
type HomeSummary = {
  scope: "home";
  title: string;
  units: Units;
  sunlight: { on: boolean; place: string | null; date: string | null; minutes: number | null };
  north: string;
  roof: Pick<RoofPlan, "shape" | "pitch" | "ridge"> & { isGuess: boolean };
  floors: FloorWithRooms[];
  warnings: string[];
  leftOut: string[];
};
type FloorDescription = { scope: "floor" } & FloorSummary & {
    rooms: (RoomDescription & WithFlooring)[];
    stairs: StairsDescription[];
  } & Parts;
export type WholeRoomDescription = { scope: "room"; floor: number } & RoomDescription & WithFlooring & Parts;
export type HomeDescription = HomeSummary | FloorDescription | WholeRoomDescription;
type Wanted = { level: Level; room: number | null; skip: number };

const MOST_ROOMS = 60;
const MOST_ROOMS_IN_SUMMARY = 40;
const MOST_WALLS = 200;
const MOST_OPENINGS = 200;
const MOST_PIECES = 100;
const MOST_SURFACES = 200;
const MOST_WARNINGS = 10;

export function describeWholeHome({ home, view }: OpenHome): HomeSummary {
  const floors = home.house.levels.map((level) => summarizeFloor(home, level));
  const { shape, pitch, ridge } = home.roof ?? USUAL_ROOF;
  return {
    scope: "home",
    title: shorten(home.title),
    units: view.units,
    sunlight: describeSunlight(view.sun),
    north: describeNorth(view.sun),
    roof: { shape, pitch, ridge, isGuess: home.roof === null },
    floors: floors.map(({ summary }) => summary),
    warnings: home.house.warnings.map((warning) => shorten(warning)),
    leftOut: [
      "Where the furniture stands, the walls, the doors and windows, the paint, and the areas of flooring. Ask for a floor or a room to get them.",
      ...floors.flatMap(({ leftOut }) => leftOut),
    ],
  };
}

export function describePartOfHome({ home, view }: OpenHome, { level, room, skip }: Wanted): HomeDescription {
  const parts = describeParts({ home, view }, { level, room, skip });
  const described = room === null ? null : describeRoomIn(level, room);
  if (described && room !== null) {
    return { scope: "room", floor: level.storey, ...described, ...describeFlooring(home, level, room), ...parts };
  }
  const rooms = keepSome(
    level.placed.rooms.flatMap((_, index) => {
      const one = describeRoomIn(level, index);
      return one ? [{ ...one, ...describeFlooring(home, level, index) }] : [];
    }),
    { most: MOST_ROOMS, name: "rooms" },
  );
  return {
    scope: "floor",
    ...sizeOf(level),
    rooms: rooms.kept,
    stairs: describeStairs(home.house, level),
    ...parts,
    leftOut: [
      ...rooms.leftOut,
      ...parts.leftOut,
      "Walls, ceilings, frames and doors without paint. Ask for a room to get them with their ids.",
    ],
  };
}

function describeParts({ home, view }: OpenHome, { level, room, skip }: Wanted): Parts {
  const north = northOf(view.sun);
  const way = compassFor(north);
  const wanted = roomIdsOf(level.placed.rooms)[room ?? -1] ?? null;
  const isHere = (one: { room: string | null }): boolean => room === null || one.room === wanted;
  const all = describeFurniture(home, level, way, view.units).filter((one) => isHere(one));
  const paint = describePaint(home, level, north).filter((one) => isHere(one));
  const openings = keepSome(
    describeOpenings(level, way).filter((one) => isHere(one)),
    { most: MOST_OPENINGS, name: "doors and windows" },
  );
  const walls = keepSome(
    describeWalls(level).filter(({ between }) => wanted === null || between.includes(wanted)),
    { most: MOST_WALLS, name: "walls" },
  );
  const furniture = keepSome(all, { most: MOST_PIECES, name: "pieces of furniture", skip });
  const surfaces = keepSome(
    paint.filter(({ color }) => room !== null || color !== null),
    { most: MOST_SURFACES, name: "painted surfaces" },
  );
  const warnings = keepSome(warningsOn(level, all), { most: MOST_WARNINGS, name: "warnings" });
  return {
    walls: walls.kept,
    openings: openings.kept,
    furniture: furniture.kept,
    surfaces: surfaces.kept,
    flooringAreas: describeAreas(home, level).filter(({ rooms }) => wanted === null || rooms.includes(wanted)),
    warnings: warnings.kept,
    leftOut: [walls, openings, furniture, surfaces, warnings].flatMap(({ leftOut }) => leftOut),
  };
}

function countPieces({ house }: Home, level: Level): number {
  return floorToArrange(house, level).onShow.pieces.length;
}

function summarizeFloor(home: Home, level: Level): { summary: FloorWithRooms; leftOut: string[] } {
  const { plan, name } = level;
  const ids = roomIdsOf(plan.rooms);
  const rooms = keepSome(
    plan.rooms.map((room, index) => ({
      ...summarizeRoom(room, ids[index] ?? ""),
      ...describeFlooring(home, level, index),
    })),
    { most: MOST_ROOMS_IN_SUMMARY, name: `rooms on ${shorten(name)}` },
  );
  const warnings = keepSome(
    plan.warnings.map((warning) => shorten(warning)),
    { most: MOST_WARNINGS, name: `warnings about ${shorten(name)}` },
  );
  const summary = {
    ...sizeOf(level),
    rooms: rooms.kept,
    stairs: describeStairs(home.house, level),
    furniture: countPieces(home, level),
    flooringAreas: countAreas(home, level),
    warnings: warnings.kept,
  };
  return { summary, leftOut: [...rooms.leftOut, ...warnings.leftOut] };
}

function sizeOf({ storey, name, plan }: Level): FloorSummary {
  return {
    floor: storey,
    name: shorten(name),
    width: round(plan.width),
    depth: round(plan.depth),
    isEstimated: plan.scale.source === "estimated",
  };
}

function warningsOn({ plan }: Level, furniture: PieceDescription[]): string[] {
  const misplaced = furniture.filter(({ isInBadPlace }) => isInBadPlace).length;
  return [
    ...(misplaced > 0 ? [`Furniture in a bad place: ${misplaced}. These pieces have isInBadPlace.`] : []),
    ...plan.warnings.map((warning) => shorten(warning)),
  ];
}

function describeSunlight({ on, settings }: View["sun"]): HomeSummary["sunlight"] {
  return {
    on,
    place: settings?.place.name ?? null,
    date: settings?.date ?? null,
    minutes: settings ? Math.round(settings.minutes) : null,
  };
}

export function northOf({ settings }: View["sun"]): number {
  return settings?.facing ?? 0;
}

function describeNorth(sun: View["sun"]): string {
  return sun.settings
    ? `The top of the plan faces ${compassFor(northOf(sun))({ x: 0, z: -1 })}.`
    : "Nobody has said which way the plan faces, so north means the top of the plan.";
}
