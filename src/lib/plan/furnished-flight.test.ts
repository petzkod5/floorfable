import { describe, expect, it } from "vitest";

import { flyIn, orbit } from "../../test/flights.ts";
import { EVAL_HOMES, gapToPiece, WARDROBE_BEDROOM } from "../../test/furnished-homes.ts";
import type { FurnishedHome } from "../../test/furnished-homes.ts";
import type { Pose } from "./flight.ts";
import type { Point } from "./path.ts";
import { CAMERA_GAP, gapToBlocks, wallBlocks } from "./wall-gaps.ts";

type CloseCall = { home: string; from: Point; gap: number };

const STEPS = 800;
const ROUNDING = 0.01;
const VIEWS = [0.001, 0.8, Math.PI / 2.1].flatMap((polar) => [0, 2, 4].map((azimuth) => orbit(12, polar, azimuth)));

const gapToWalls = ({ plan }: FurnishedHome) => {
  const blocks = wallBlocks(plan);
  return (point: Point) => gapToBlocks(point, blocks);
};

function closestInTheAir(home: FurnishedHome, from: Pose): number {
  const toWalls = gapToWalls(home);
  const { poses } = flyIn(home.surroundings, from, STEPS);
  const flown = poses.filter(({ climbing }) => !climbing);
  return Math.min(
    ...flown.map((pose) => Math.min(toWalls(pose), ...home.pieces.map((piece) => gapToPiece(pose, piece)))),
  );
}

function findCloseCalls(homes: FurnishedHome[]): CloseCall[] {
  return homes
    .flatMap((home) => VIEWS.map((from) => ({ home: home.name, from, gap: closestInTheAir(home, from) })))
    .filter(({ gap }) => gap < CAMERA_GAP - ROUNDING);
}

describe("flying into a furnished home", () => {
  it("comes down beside the wardrobe of a bedroom without a door, not through it", () => {
    const { pieces, surroundings } = WARDROBE_BEDROOM;
    const wardrobes = pieces.filter(({ type }) => type === "wardrobe");
    const flights = VIEWS.map((from) => flyIn(surroundings, from));
    const gaps = flights.flatMap(({ poses }) =>
      poses.flatMap((pose) => wardrobes.map((wardrobe) => gapToPiece(pose, wardrobe))),
    );

    expect(wardrobes).toHaveLength(1);
    expect(flights.every(({ arrival }) => arrival.door === null)).toBe(true);
    expect(Math.min(...gaps)).toBeGreaterThan(CAMERA_GAP - ROUNDING);
  });

  it("stays clear of furniture and walls all the way in", () => {
    expect(findCloseCalls(EVAL_HOMES)).toStrictEqual([]);
  });
});
