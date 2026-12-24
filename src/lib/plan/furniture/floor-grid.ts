import { cornersOf, isWithin } from "../box.ts";
import type { Box } from "../box.ts";
import { boundsOf, crossingsAt, isBetweenCrossings } from "../geometry.ts";
import type { Bounds, Spot } from "../geometry.ts";

type Area = { firstRow: number; lastRow: number; firstColumn: number; lastColumn: number };

export const SQUARE = 0.1;
const MARGIN = 0.5;

export class FloorGrid {
  readonly count: number;
  readonly neighbors: number[];
  private readonly left: number;
  private readonly top: number;
  private readonly columns: number;
  private readonly rows: number;

  constructor(spots: Spot[]) {
    const { left, right, top, bottom } = boundsOf(spots);
    this.left = left - MARGIN;
    this.top = top - MARGIN;
    this.columns = Math.ceil((right + MARGIN - this.left) / SQUARE);
    this.rows = Math.ceil((bottom + MARGIN - this.top) / SQUARE);
    this.count = this.columns * this.rows;
    this.neighbors = [-1, 1, -this.columns, this.columns];
  }

  squareAt({ x, z }: Spot): number | null {
    const column = Math.floor((x - this.left) / SQUARE);
    const row = Math.floor((z - this.top) / SQUARE);
    const isOnGrid = column >= 0 && row >= 0 && column < this.columns && row < this.rows;
    return isOnGrid ? row * this.columns + column : null;
  }

  squaresIn(corners: Spot[]): number[] {
    const { firstRow, lastRow, firstColumn, lastColumn } = this.areaWithin(boundsOf(corners));
    const squares: number[] = [];
    for (let row = firstRow; row <= lastRow; row++) {
      const crossings = crossingsAt(this.top + (row + 0.5) * SQUARE, corners);
      for (let column = firstColumn; column <= lastColumn; column++) {
        if (isBetweenCrossings(this.left + (column + 0.5) * SQUARE, crossings)) {
          squares.push(row * this.columns + column);
        }
      }
    }
    return squares;
  }

  squaresNear(box: Box, reach: number): number[] {
    const squares: number[] = [];
    this.someNear(box, reach, (square) => {
      squares.push(square);
      return false;
    });
    return squares;
  }

  someNear(box: Box, reach: number, isWanted: (square: number) => boolean): boolean {
    const { left, right, top, bottom } = boundsOf(cornersOf(box));
    const around = { left: left - reach, right: right + reach, top: top - reach, bottom: bottom + reach };
    const { firstRow, lastRow, firstColumn, lastColumn } = this.areaWithin(around);
    for (let row = firstRow; row <= lastRow; row++) {
      for (let column = firstColumn; column <= lastColumn; column++) {
        const middle = { x: this.left + (column + 0.5) * SQUARE, z: this.top + (row + 0.5) * SQUARE };
        if (isWithin(reach, middle, box) && isWanted(row * this.columns + column)) {
          return true;
        }
      }
    }
    return false;
  }

  fillWithin(squares: Uint8Array, bounds: Bounds, value: number): void {
    const { firstRow, lastRow, firstColumn, lastColumn } = this.areaWithin(bounds);
    const width = Math.max(0, lastColumn - firstColumn + 1);
    for (let row = firstRow; row <= lastRow; row++) {
      const first = row * this.columns + firstColumn;
      squares.fill(value, first, first + width);
    }
  }

  private areaWithin({ left, right, top, bottom }: Bounds): Area {
    return {
      firstRow: firstWithin(top - this.top),
      lastRow: lastWithin(bottom - this.top, this.rows),
      firstColumn: firstWithin(left - this.left),
      lastColumn: lastWithin(right - this.left, this.columns),
    };
  }
}

function firstWithin(offset: number): number {
  return Math.max(1, Math.ceil(offset / SQUARE - 0.5));
}

function lastWithin(offset: number, count: number): number {
  return Math.min(count - 2, Math.floor(offset / SQUARE - 0.5));
}
