import { wallBox } from "../box.ts";
import type { Box } from "../box.ts";
import type { Spot } from "../geometry.ts";
import type { Plan } from "../model.ts";
import { findRoof } from "../roof.ts";
import { SQUARE } from "./floor-grid.ts";
import type { FloorGrid } from "./floor-grid.ts";

const HALF_DIAGONAL = SQUARE * 0.71;

export class Outdoors {
  readonly squares: Uint8Array;
  private readonly grid: FloorGrid;

  constructor(plan: Plan, grid: FloorGrid, squaresByRoom: number[][]) {
    this.grid = grid;
    this.squares = findOutdoors(plan, grid, squaresByRoom);
  }

  covers(spot: Spot): boolean {
    const square = this.grid.squareAt(spot);
    return square === null || this.squares[square] === 1;
  }

  entriesAlong(spots: Spot[]): number[] {
    const entries: number[] = [];
    let wasCovered = false;
    for (const [index, spot] of spots.entries()) {
      const isCovered = this.covers(spot);
      if (isCovered && !wasCovered) {
        entries.push(index);
      }
      wasCovered = isCovered;
    }
    return entries;
  }

  isNear(box: Box, reach: number): boolean {
    return this.grid.someNear(box, reach + HALF_DIAGONAL, (square) => this.squares[square] === 1);
  }
}

function findOutdoors(plan: Plan, grid: FloorGrid, squaresByRoom: number[][]): Uint8Array {
  const outdoors = new Uint8Array(grid.count).fill(1);
  for (const { x, z, width, depth } of findRoof(plan)) {
    grid.fillWithin(outdoors, { left: x, right: x + width, top: z, bottom: z + depth }, 0);
  }
  const indoors = [...squaresByRoom, ...plan.walls.map((wall) => grid.squaresNear(wallBox(wall), SQUARE))];
  for (const squares of indoors) {
    for (const square of squares) {
      outdoors[square] = 0;
    }
  }
  return outdoors;
}
