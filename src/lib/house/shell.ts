import { cornersOf, wallBox } from "../plan/box.ts";
import type { Spot, Segment } from "../plan/geometry.ts";
import { distance, spotBetween } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import type { Slab } from "../plan/roof.ts";
import { WALL_HEIGHT } from "../plan/walls.ts";
import { cutOut } from "./cut.ts";
import { blockFaces, blockUnderFloor, facingDown, facingUp, upright } from "./faces.ts";
import type { Face } from "./faces.ts";
import { FLOOR_THICKNESS, isCoveredOutside, JUST_BELOW_FLOOR, STOREY_HEIGHT } from "./level.ts";
import type { Hole, Level, LevelShape } from "./level.ts";
import { openEdges, railedEdges } from "./open-edges.ts";
import { directionFrom } from "./ramps.ts";
import type { HouseStair } from "./stairs.ts";

const JUST_ABOVE_WALLS = WALL_HEIGHT + 0.002;
const RAIL_HEIGHT = 0.95;
const RAIL = 0.05;
const BALUSTER = 0.022;
const BALUSTER_GAP = 0.12;

type Overhead = Pick<Level, "cover" | "holes">;

export const NOTHING_ABOVE: Overhead = { cover: [], holes: [] };

export function undersideOf(
  { placed, cover, base }: Pick<Level, "placed" | "cover" | "base">,
  holesAbove: Hole[],
): Face[] {
  const holes = outlinesOf(holesAbove);
  const porches = placed.rooms.filter((room) => isCoveredOutside(room)).map(({ corners }) => corners);
  return [...cover.map((slab) => cornersOfSlab(slab)), ...porches]
    .flatMap((outline) => cutOut(outline, holes))
    .map((piece) => facingDown(piece, base + JUST_ABOVE_WALLS));
}

export function deckOver({ cover, base }: Pick<Level, "cover" | "base">, above: Overhead): Face[] {
  const holes = outlinesOf(above.holes);
  const height = base + STOREY_HEIGHT - JUST_BELOW_FLOOR;
  const own = cover.map((slab) => cornersOfSlab(slab));
  const next = above.cover.map((slab) => cornersOfSlab(slab));
  return [
    ...[...own, ...next].flatMap((outline) => cutOut(outline, holes)).map((piece) => facingUp(piece, height)),
    ...next.flatMap((outline) => cutOut(outline, holes)).map((piece) => facingDown(piece, base + WALL_HEIGHT + 0.004)),
  ];
}

export function rimOf({ placed, base }: Pick<Level, "placed" | "base">): Face[] {
  return placed.walls.flatMap((wall) =>
    blockUnderFloor(wallBox(wall), { bottom: base + WALL_HEIGHT, top: base + STOREY_HEIGHT }),
  );
}

export function liningOf(level: LevelShape): Face[] {
  return openEdges(level).map((edge) => upright(edge, { bottom: level.base - FLOOR_THICKNESS, top: level.base }));
}

export function railsOf(level: LevelShape, stairs: HouseStair[]): Face[] {
  const edges = railedEdges(level, stairs);
  return edges.flatMap((edge) => {
    const isJoined = edges.some(({ end }) => distance(end, edge.start) < RAIL / 2);
    return railAlong(edge, { base: level.base, isJoined });
  });
}

export function outlinesOf(holes: Hole[]): Spot[][] {
  return holes.map(({ corners }) => corners);
}

function railAlong({ start, end }: Segment, { base, isJoined }: { base: number; isJoined: boolean }): Face[] {
  const along = directionFrom(start, end);
  const from = away(start, along, isJoined ? RAIL / 2 : -RAIL / 2);
  const to = away(end, along, RAIL / 2);
  const handrail = { at: spotBetween(from, to, 0.5), along, width: distance(from, to), depth: RAIL };
  const gaps = Math.max(1, Math.round(distance(start, end) / BALUSTER_GAP));
  const balusters = Array.from({ length: gaps + 1 }, (_, index) => {
    const isPost = index === 0 || index === gaps;
    const size = isPost ? RAIL : BALUSTER;
    return blockFaces(
      { at: spotBetween(start, end, index / gaps), along, width: size, depth: size },
      { bottom: base, top: base + RAIL_HEIGHT - RAIL },
    );
  });
  return [
    ...blockFaces(handrail, { bottom: base + RAIL_HEIGHT - RAIL, top: base + RAIL_HEIGHT }),
    ...balusters.slice(isJoined ? 1 : 0).flat(),
  ];
}

export function cornersOfSlab({ x, z, width, depth }: Slab): Spot[] {
  return cornersOf({ at: { x: x + width / 2, z: z + depth / 2 }, along: { x: 1, z: 0 }, width, depth });
}
