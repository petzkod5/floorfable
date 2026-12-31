import type { Spot } from "../geometry.ts";
import type { Plan, Wall } from "../model.ts";
import { cutsBeside } from "../wall-cuts.ts";
import { pointOnWall, solidWall } from "../walls.ts";
import type { SolidWall, WallPiece } from "../walls.ts";
import { onStorey } from "./coats.ts";
import type { PaintTarget } from "./coats.ts";
import { framesBeside, framesIn } from "./frames.ts";
import type { Side } from "./stretches.ts";
import { findSurfaces, isOnStretch } from "./surfaces.ts";
import type { Surface } from "./surfaces.ts";

export type BlockSide = "start" | "end" | "top" | "bottom" | "right" | "left";
export type BlockSides = Record<BlockSide, PaintTarget | null> & { wall: Wall; part: string };
export type Paintwork = { walls: SolidWall[]; surfaces: Surface[]; sides: BlockSides[] };

export function planPaintwork(plan: Plan, storey = 0, cutAt: Spot[] = []): Paintwork {
  const surfaces = findSurfaces(plan).map((surface) => onStorey(surface, storey));
  const walls = plan.walls.map((wall) => solidWall(wall, [...cutsIn(wall, surfaces), ...cutsBeside(wall, cutAt)]));
  const sides = walls.flatMap(({ wall, blocks }, index) => {
    const frames = framesIn(wall).map((frame) => onStorey(frame, storey));
    const cuts = cutsBeside(wall, cutAt);
    return blocks.map((block) => ({
      wall,
      part: cuts.length > 0 ? `${index} ${cuts.filter((cut) => cut < (block.from + block.to) / 2).length}` : "",
      ...framesBeside(block, frames),
      ...findSides(wall, block, surfaces),
    }));
  });
  return { walls, surfaces, sides };
}

function cutsIn(wall: Wall, surfaces: Surface[]): number[] {
  return surfaces
    .flatMap(({ stretches }) => stretches)
    .filter((stretch) => stretch.wall === wall)
    .flatMap(({ from, to }) => [from, to]);
}

function findSides(wall: Wall, block: WallPiece, surfaces: Surface[]): Pick<BlockSides, "right" | "left"> {
  const isFirst = block.from <= -wall.extendStart;
  const isLast = block.to >= wall.length + wall.extendEnd;
  const middle = (block.from + block.to) / 2;
  return {
    ...(isFirst && { start: surfaceOverTip(pointOnWall(wall, block.from), wall.start, wall.end, surfaces) }),
    ...(isLast && { end: surfaceOverTip(pointOnWall(wall, block.to), wall.end, wall.start, surfaces) }),
    right: surfaceBeside(wall, 1, middle, surfaces),
    left: surfaceBeside(wall, -1, middle, surfaces),
  };
}

function surfaceBeside(wall: Wall, side: Side, along: number, surfaces: Surface[]): Surface | null {
  return findSurface(
    surfaces,
    (stretch) => stretch.wall === wall && stretch.side === side && along > stretch.from && along < stretch.to,
  );
}

function surfaceOverTip(tip: Spot, near: Spot, far: Spot, surfaces: Surface[]): Surface | null {
  const length = Math.hypot(near.x - far.x, near.z - far.z);
  const facing = { x: (near.x - far.x) / length, z: (near.z - far.z) / length };
  return findSurface(surfaces, (stretch) => isOnStretch(tip, facing, stretch));
}

function findSurface(
  surfaces: Surface[],
  isWanted: (stretch: Surface["stretches"][number]) => boolean,
): Surface | null {
  return surfaces.find(({ stretches }) => stretches.some((stretch) => isWanted(stretch))) ?? null;
}
