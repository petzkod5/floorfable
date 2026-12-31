import { clamp, distance } from "./geometry.ts";
import type { Spot } from "./geometry.ts";
import type { Opening, Wall } from "./model.ts";

export type WallPiece = { material: "wall" | "glass"; from: number; to: number; bottom: number; top: number };

export type SolidWall = { wall: Wall; blocks: WallPiece[] };

export const WALL_HEIGHT = 2.5;
export const GLASS_THICKNESS = 0.02;
export const DOOR_TOP = 2.05;
export const WINDOW_SILL = 0.9;

export function wallPieces(wall: Wall, openings = wall.openings): WallPiece[] {
  const pieces: WallPiece[] = [];
  let reached = -wall.extendStart;
  for (const opening of openings) {
    if (opening.from > reached) {
      pieces.push({ material: "wall", from: reached, to: opening.from, bottom: 0, top: WALL_HEIGHT });
    }
    pieces.push(...piecesAround(opening));
    reached = opening.to;
  }
  const end = wall.length + wall.extendEnd;
  if (end > reached) {
    pieces.push({ material: "wall", from: reached, to: end, bottom: 0, top: WALL_HEIGHT });
  }
  return pieces;
}

export function openingsIn({ openings, fromBelow = [] }: Wall): Opening[] {
  return [...openings, ...fromBelow].toSorted((first, second) => first.from - second.from);
}

export function goesOnAbove(opening: Opening): boolean {
  return heightsOf(opening).top > WALL_HEIGHT;
}

export function solidStretches(wall: Wall): WallPiece[] {
  return wallPieces(wall).filter(({ bottom, top }) => bottom === 0 && top === WALL_HEIGHT);
}

export function solidWall(wall: Wall, cuts: number[]): SolidWall {
  const blocks = wallPieces(wall, openingsIn(wall))
    .filter(({ material }) => material === "wall")
    .flatMap((piece) => cutPiece(piece, cuts));
  return { wall, blocks };
}

function cutPiece(piece: WallPiece, cuts: number[]): WallPiece[] {
  const inside = [...new Set(cuts)]
    .filter((cut) => cut > piece.from && cut < piece.to)
    .toSorted((first, second) => first - second);
  const starts = [piece.from, ...inside];
  return starts.map((from, index) => ({ ...piece, from, to: inside[index] ?? piece.to }));
}

export function heightsOf({ kind, raised }: Opening): { bottom: number; top: number } {
  return raised ?? { bottom: kind === "window" ? WINDOW_SILL : 0, top: DOOR_TOP };
}

function piecesAround(opening: Opening): WallPiece[] {
  const { kind, from, to } = opening;
  const { bottom, top } = heightsOf(opening);
  const lintel: WallPiece = { material: "wall", from, to, bottom: Math.max(top, 0), top: WALL_HEIGHT };
  if (kind !== "window") {
    return [lintel];
  }
  return [
    ...(bottom > 0 ? [{ material: "wall" as const, from, to, bottom: 0, top: bottom }] : []),
    ...(goesOnAbove(opening) ? [] : [{ material: "glass" as const, from, to, bottom, top }, lintel]),
  ];
}

export function pointOnWall(wall: Wall, along: number): Spot {
  const share = along / wall.length;
  return {
    x: wall.start.x + (wall.end.x - wall.start.x) * share,
    z: wall.start.z + (wall.end.z - wall.start.z) * share,
  };
}

export function directionOf({ start, end, length }: Wall): Spot {
  return { x: (end.x - start.x) / length, z: (end.z - start.z) / length };
}

export function distanceAlongWall(spot: Spot, wall: Wall): number {
  return (
    ((spot.x - wall.start.x) * (wall.end.x - wall.start.x) + (spot.z - wall.start.z) * (wall.end.z - wall.start.z)) /
    wall.length
  );
}

export function distanceToWall(spot: Spot, wall: Wall): number {
  return distance(spot, pointOnWall(wall, clamp(distanceAlongWall(spot, wall), 0, wall.length)));
}
