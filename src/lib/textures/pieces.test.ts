import { describe, expect, it } from "vitest";

import { itemAt } from "../item-at.ts";
import { FLOOR_TILES, OAK_BOARDS } from "../materials.ts";
import { pieceAt, SHIFT_PER_ROW } from "./pieces.ts";

describe("pieceAt", () => {
  it("numbers the pieces row by row and measures from their middle in metres", () => {
    const tile = pieceAt(FLOOR_TILES, 2, 0.3, 0.55);

    expect(tile.index).toBe(11);
    expect(tile.fromMiddle.x).toBeCloseTo(0);
    expect(tile.fromMiddle.y).toBeCloseTo(0.1);
    expect(tile.toEdge).toBeCloseTo(0.1);
  });

  it("starts each row of boards further along, so their ends never line up", () => {
    const rows = Array.from({ length: OAK_BOARDS.rows }, (_, row) => row);
    const starts = rows.map((row) => (row * SHIFT_PER_ROW) % 1);

    for (const [row, start] of starts.entries()) {
      const board = pieceAt(OAK_BOARDS, 1.7, start, (row + 0.5) / OAK_BOARDS.rows);

      expect(board.index).toBe(row);
      expect(board.toEdge).toBeCloseTo(0);
    }

    const gaps = starts.slice(1).map((start, row) => Math.abs(start - itemAt(starts, row)));

    expect(Math.min(...gaps)).toBeGreaterThan(0.2);
  });
});
