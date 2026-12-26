import { describe, expect, it } from "vitest";

import { distance, edgesOf } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { cutOut, signedArea } from "./cut.ts";
import { joinSeams } from "./join-seams.ts";

function rectangle(left: number, top: number, right: number, bottom: number): Spot[] {
  return [
    { x: left, z: top },
    { x: right, z: top },
    { x: right, z: bottom },
    { x: left, z: bottom },
  ];
}

function areaOf(pieces: Spot[][]): number {
  return pieces.reduce((sum, piece) => sum + signedArea(piece), 0);
}

describe("joinSeams", () => {
  it("lets no corner of the ground lie within the edge of another piece, where a gap would show", () => {
    const holes = [rectangle(-8, -2, -4, 1), rectangle(-10, -1.5, -6, 0.5), rectangle(1, 2, 2, 7)];
    const pieces = cutOut(rectangle(-100, -100, 100, 100), holes);
    const joined = joinSeams(pieces);
    const gaps = joined
      .flatMap((piece) => edgesOf(piece))
      .flatMap(({ start, end }) =>
        joined.flat().filter((corner) => {
          const [before, after] = [distance(start, corner), distance(corner, end)];
          return [before > 1e-3, after > 1e-3, before + after - distance(start, end) < 1e-9].every(Boolean);
        }),
      );

    expect(gaps).toStrictEqual([]);
    expect(areaOf(joined)).toBeCloseTo(areaOf(pieces));
  });
});
