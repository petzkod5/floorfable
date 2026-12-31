import { facing, footprint, overlaps } from "./box.ts";
import type { ShownPiece, Standing } from "./furniture/catalog.ts";
import { basinSpots } from "./furniture/vanities.ts";
import type { Spot } from "./geometry.ts";
import type { Plan, Wall } from "./model.ts";
import { away } from "./path.ts";
import { distanceAlongWall, pointOnWall, solidStretches } from "./walls.ts";

export type WallMirror = { at: Spot; angle: number; width: number; bottom: number; top: number };
type Basin = Pick<Standing, "at" | "angle" | "width" | "depth">;
type Hanging = { mirror: WallMirror; gap: number };

const BOTTOM = 1.15;
const TOP = 1.95;
const SPARE_WIDTH = 0.05;
const WIDEST_OVER_VANITY = 0.76;
const THICKNESS = 0.02;
const FARTHEST_FROM_WALL = 0.3;
const DEEPEST_IN_WALL = 0.05;
const SQUARE_ENOUGH = 0.98;

export function mirrorsOver({ walls }: Plan, pieces: ShownPiece[]): WallMirror[] {
  const hanging = pieces.filter((piece) => hangsWhereMirrorsDo(piece));
  return pieces
    .flatMap((piece) => basinsOf(piece))
    .flatMap((basin) => {
      const [nearest] = walls
        .flatMap((wall) => hangOn(wall, basin))
        .toSorted((first, second) => first.gap - second.gap);
      return nearest && !hanging.some((piece) => covers(piece, nearest.mirror)) ? [nearest.mirror] : [];
    });
}

export function changesMirrors(piece: ShownPiece): boolean {
  return basinsOf(piece).length > 0 || hangsWhereMirrorsDo(piece);
}

function basinsOf(piece: ShownPiece): Basin[] {
  if (piece.type === "washbasin") {
    return [piece];
  }
  if (piece.type !== "cabinet" || !piece.vanity) {
    return [];
  }
  const { at, angle, width, depth, vanity } = piece;
  const { along } = footprint(piece);
  const across = basinSpots(piece, vanity).map(({ x }) => x);
  return across.map((x) => {
    const toEnd = width / 2 - Math.abs(x);
    const toNext = Math.min(...across.filter((other) => other !== x).map((other) => Math.abs(other - x) / 2));
    return { at: away(at, along, x), angle, depth, width: Math.min(toEnd * 2, toNext * 2, WIDEST_OVER_VANITY) };
  });
}

function hangsWhereMirrorsDo({ bottom, height }: ShownPiece): boolean {
  return bottom > 0 && bottom < TOP && bottom + height > BOTTOM;
}

function covers(piece: ShownPiece, { at, angle, width }: WallMirror): boolean {
  return overlaps(footprint(piece), footprint({ at, angle, width, depth: THICKNESS }));
}

function hangOn(wall: Wall, { at, angle, width: basinWidth, depth }: Basin): Hanging[] {
  const ahead = facing(angle);
  const back = away(at, ahead, -depth / 2);
  const reach = distanceAlongWall(back, wall);
  const middle = pointOnWall(wall, reach);
  const inward = inwardFrom(wall, ahead);
  const gap = (back.x - middle.x) * inward.x + (back.z - middle.z) * inward.z - wall.thickness / 2;
  const isSquare = inward.x * ahead.x + inward.z * ahead.z > SQUARE_ENOUGH;
  const width = basinWidth - SPARE_WIDTH;
  const isBacked = solidStretches(wall).some(({ from, to }) => reach - width / 2 >= from && reach + width / 2 <= to);
  if (!isSquare || !isBacked || gap < -DEEPEST_IN_WALL || gap > FARTHEST_FROM_WALL) {
    return [];
  }
  const face = away(middle, inward, wall.thickness / 2);
  return [{ mirror: { at: face, angle: Math.atan2(inward.x, inward.z), width, bottom: BOTTOM, top: TOP }, gap }];
}

function inwardFrom({ start, end, length }: Wall, ahead: Spot): Spot {
  const across = { x: -(end.z - start.z) / length, z: (end.x - start.x) / length };
  const side = across.x * ahead.x + across.z * ahead.z < 0 ? -1 : 1;
  return { x: across.x * side, z: across.z * side };
}
