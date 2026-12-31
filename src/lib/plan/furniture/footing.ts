import { cornersOf, distanceToBox, footprint, overlaps, wallBox } from "../box.ts";
import type { Box } from "../box.ts";
import { boundsOf, isInside } from "../geometry.ts";
import type { Bounds, Spot } from "../geometry.ts";
import type { Wall } from "../model.ts";
import { wallPieces } from "../walls.ts";
import type { Standing } from "./catalog.ts";
import { edgeAround } from "./edge-around.ts";

type Patch = { corners: Spot[]; bounds: Bounds };
type Heights = { bottom: number; top: number };
export type WallPart = Heights & { box: Box; isSolid: boolean };
export type Ground = { floors: Patch[]; fringes: Patch[]; holes: Patch[]; voids: Patch[] };
export type Ceiling = { height: number; covers: Patch[]; gaps: Patch[] };
export type Footing = Ground & {
  ceilings: Ceiling[];
  walls: Box[];
  wallParts: WallPart[];
  stairs: Box[];
  stairOpenings: Box[];
  doorways: Box[];
};
export type BadFooting = "wall" | "stairs" | "stair-opening" | "no-floor";

const MAY_OVERLAP_BY = 0.02;
const TOUCHING = 1e-6;

export function patchOf(corners: Spot[]): Patch {
  return { corners, bounds: boundsOf(corners) };
}

export function partsOf(wall: Wall): WallPart[] {
  return wallPieces(wall).map((piece) => ({
    box: wallBox(wall, piece),
    bottom: piece.bottom,
    top: piece.top,
    isSolid: piece.material === "wall",
  }));
}

export function spaceTakenBy(piece: Standing): Box {
  const box = footprint(piece);
  return { ...box, width: withoutEdges(box.width), depth: withoutEdges(box.depth) };
}

export function heightsTakenBy({ bottom, height }: Pick<Standing, "bottom" | "height">): Heights {
  const middle = bottom + height / 2;
  const reach = withoutEdges(height) / 2;
  return { bottom: middle - reach, top: middle + reach };
}

export function isLevelWith(first: Heights, second: Heights): boolean {
  return first.bottom < second.top && second.bottom < first.top;
}

export function badFootingOf(
  space: Box,
  { walls, stairs, stairOpenings, ...ground }: Omit<Footing, "ceilings" | "doorways" | "wallParts">,
): BadFooting | null {
  const isOver = (box: Box): boolean => overlaps(space, box);
  if (walls.some((box) => isOver(box))) {
    return "wall";
  }
  if (stairs.some((box) => isOver(box))) {
    return "stairs";
  }
  if (stairOpenings.some((box) => isOver(box))) {
    return "stair-opening";
  }
  return isOnGround(space, ground) ? null : "no-floor";
}

export function isThroughCeiling(piece: Standing, { ceilings }: Pick<Footing, "ceilings">): boolean {
  const top = piece.bottom + piece.height;
  const tooLow = ceilings.filter(({ height }) => top > height + TOUCHING);
  return tooLow.some((ceiling) => isUnder(spaceTakenBy(piece), ceiling));
}

function isUnder(space: Box, { covers, gaps }: Ceiling): boolean {
  const bounds = boundsOf(cornersOf(space));
  const near = covers.filter((patch) => meet(patch.bounds, bounds));
  return [space.at, ...edgeAround(space, 0)].some((spot) => isIn(spot, near) && !isIn(spot, gaps));
}

export function isInDoorway(space: Box, { doorways }: Pick<Footing, "doorways">): boolean {
  return doorways.some((box) => overlaps(space, box));
}

function withoutEdges(side: number): number {
  return Math.max(side - MAY_OVERLAP_BY * 2, side / 2);
}

function isOnGround(space: Box, ground: Ground): boolean {
  const { floors, fringes, holes, voids } = groundNear(space, ground);
  const isFloor = (spot: Spot): boolean => isIn(spot, floors) && !isIn(spot, holes) && !isIn(spot, voids);
  const isReachable = (spot: Spot): boolean => isFloor(spot) || (isIn(spot, fringes) && !isIn(spot, voids));
  const cornersBelow = [...holes, ...voids]
    .flatMap(({ corners }) => corners)
    .filter((corner) => distanceToBox(corner, space) === 0);
  return isFloor(space.at) && [...edgeAround(space, 0), ...cornersBelow].every((spot) => isReachable(spot));
}

function groundNear(space: Box, { floors, fringes, holes, voids }: Ground): Ground {
  const bounds = boundsOf(cornersOf(space));
  const near = (patches: Patch[]): Patch[] => patches.filter((patch) => meet(patch.bounds, bounds));
  return { floors: near(floors), fringes: near(fringes), holes: near(holes), voids: near(voids) };
}

function isIn(spot: Spot, patches: Patch[]): boolean {
  return patches.some(({ corners }) => isInside(spot, corners));
}

function meet(first: Bounds, second: Bounds): boolean {
  return (
    first.left <= second.right && second.left <= first.right && first.top <= second.bottom && second.top <= first.bottom
  );
}
