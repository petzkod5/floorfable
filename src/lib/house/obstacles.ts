import { cornersOf, footprint, outlineOf, overlaps, wallBox } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import { SILL_REACH } from "../plan/casings.ts";
import type { ShownPiece } from "../plan/furniture/catalog.ts";
import { isInside } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Opening, Wall } from "../plan/model.ts";
import type { House } from "./house.ts";
import type { Level } from "./level.ts";
import { outlinesOf } from "./shell.ts";

type Doorway = { wall: Wall; opening: Opening };
export type Furnished = { level: Level; stairs: House["stairs"]; pieces: ShownPiece[] };

type Heights = { bottom: number; top: number };

const IN_FRONT_OF_OPENINGS = 0.12;

export class Obstacles {
  private readonly walls: Box[];
  private readonly boxes: Box[];
  private readonly holes: Spot[][];

  constructor({ wall, opening }: Doorway, { level, stairs, pieces }: Furnished, heights: Heights) {
    const { placed, base, holes } = level;
    this.walls = placed.walls.map((one) => wallBox(one));
    this.boxes = [
      ...placed.walls.filter((one) => one !== wall).map((one) => wallBox(one)),
      ...placed.walls.flatMap((one) =>
        one.openings.filter((other) => other !== opening).map((other) => spaceBefore(one, other)),
      ),
      ...stairs
        .filter(({ bottom, top }) => bottom === base || top === base)
        .flatMap(({ ramps }) => ramps.map(({ box }) => box)),
      ...pieces
        .filter(({ bottom, height }) => bottom + height > heights.bottom && bottom < heights.top)
        .map((piece) => footprint(piece)),
    ];
    this.holes = outlinesOf(holes);
  }

  leaveFree(space: Box): boolean {
    return !this.boxes.some((box) => overlaps(space, box)) && !this.holes.some((hole) => meets(space, hole));
  }

  isInWall(spot: Spot): boolean {
    return this.walls.some((box) => isInside(spot, cornersOf(box)));
  }
}

function spaceBefore(wall: Wall, { from, to }: Opening): Box {
  return wallBox(wall, { from: from - SILL_REACH, to: to + SILL_REACH }, IN_FRONT_OF_OPENINGS);
}

function meets(space: Box, outline: Spot[]): boolean {
  return (
    cornersOf(space).some((corner) => isInside(corner, outline)) ||
    outlineOf(outline).edges.some((edge) => overlaps(space, edge))
  );
}
