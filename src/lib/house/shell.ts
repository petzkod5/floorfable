import { cornersOf } from "../plan/box.ts";
import type { Spot, Segment } from "../plan/geometry.ts";
import { distance, spotBetween } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import type { Slab } from "../plan/roof.ts";
import { WALL_HEIGHT } from "../plan/walls.ts";
import { cutOut } from "./cut.ts";
import { blockFaces, facingDown, facingUp, upright } from "./faces.ts";
import type { Face } from "./faces.ts";
import { FLOOR_THICKNESS, isCoveredOutside, JUST_BELOW_FLOOR, STOREY_HEIGHT } from "./level.ts";
import type { Hole, Level, LevelShape } from "./level.ts";
import { openEdges, railedEdges } from "./open-edges.ts";
import type { Side } from "./open-edges.ts";
import { directionFrom } from "./ramps.ts";
import type { HouseStair } from "./stairs.ts";
import { besideGaps, gapsForWindows } from "./windows-from-below.ts";

const JUST_ABOVE_WALLS = WALL_HEIGHT + 0.002;
const RAIL_HEIGHT = 0.95;
const RAIL = 0.05;
const BALUSTER = 0.022;
const BALUSTER_GAP = 0.12;

type Overhead = { cover: Slab[]; gaps: Spot[][] };

export const NOTHING_ABOVE: Overhead = { cover: [], gaps: [] };

export function overheadOf({ cover, holes, placed }: LevelShape): Overhead {
  return { cover, gaps: [...outlinesOf(holes), ...gapsForWindows(placed.walls).map((gap) => cornersOf(gap))] };
}

export function undersideOf(
  { placed, cover, base }: Pick<Level, "placed" | "cover" | "base">,
  gapsAbove: Spot[][],
): Face[] {
  const porches = placed.rooms.filter((room) => isCoveredOutside(room)).map(({ corners }) => corners);
  return [...cover.map((slab) => cornersOfSlab(slab)), ...porches]
    .flatMap((outline) => cutOut(outline, gapsAbove))
    .map((piece) => facingDown(piece, base + JUST_ABOVE_WALLS));
}

export function deckOver({ cover, base }: Pick<Level, "cover" | "base">, above: Overhead): Face[] {
  const height = base + STOREY_HEIGHT - JUST_BELOW_FLOOR;
  const own = cover.map((slab) => cornersOfSlab(slab));
  const { gaps } = above;
  const next = above.cover.map((slab) => cornersOfSlab(slab));
  return [
    ...[...own, ...next].flatMap((outline) => cutOut(outline, gaps)).map((piece) => facingUp(piece, height)),
    ...next.flatMap((outline) => cutOut(outline, gaps)).map((piece) => facingDown(piece, base + WALL_HEIGHT + 0.004)),
  ];
}

export function liningOf(level: LevelShape): Face[] {
  const gaps = gapsForWindows(level.placed.walls);
  const edges = openEdges(level).flatMap((edge) => besideGaps(edge, gaps));
  return edges.map((edge) => upright(edge, { bottom: level.base - FLOOR_THICKNESS, top: level.base }));
}

export function railsOf(level: LevelShape, stairs: HouseStair[]): Face[] {
  const edges = railedEdges(level, stairs);
  return edges.flatMap((edge) => {
    if (edge.hole.guard !== undefined) {
      return lowWallAlong(edge, edge.hole.guard, level.base);
    }
    const isJoined = edges.some(({ end }) => distance(end, edge.start) < RAIL / 2);
    return railAlong(edge, { base: level.base, isJoined });
  });
}

function lowWallAlong({ start, end, outward }: Side, thickness: number, base: number): Face[] {
  const at = away(spotBetween(start, end, 0.5), outward, thickness / 2);
  const box = { at, along: directionFrom(start, end), width: distance(start, end), depth: thickness };
  return blockFaces(box, { bottom: base, top: base + RAIL_HEIGHT });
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
