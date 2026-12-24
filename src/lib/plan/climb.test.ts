import { describe, expect, it } from "vitest";

import { flightFrom, lookFrom, TEST_HOMES } from "../../test/flights.ts";
import { planArrival } from "./entrance.ts";
import type { Flight } from "./flight.ts";
import type { Plan } from "./model.ts";
import type { Point } from "./path.ts";
import { surroundingsOf } from "./surroundings.ts";
import { gapAlong, gapToBlocks, CAMERA_GAP, wallBlocks } from "./wall-gaps.ts";
import type { Block } from "./wall-gaps.ts";
import { pointOnWall } from "./walls.ts";

const RECESS = 0.06;
const MOMENT = 0.01;

const scatter = (index: number, stride: number) => (index * stride) % 1;

function scatteredIn({ width, depth }: Plan): Point[] {
  return Array.from({ length: 60 }, (_, index) => ({
    x: (scatter(index, 0.7549) - 0.5) * width,
    y: 0.1 + scatter(index, 0.5698) * 2.6,
    z: (scatter(index, 0.4301) - 0.5) * depth,
  }));
}

function inWindowRecesses({ walls }: Plan): Point[] {
  return walls.flatMap((wall) =>
    wall.openings
      .filter(({ kind }) => kind === "window")
      .map(({ from, to }) => pointOnWall(wall, (from + to) / 2))
      .flatMap(({ x, z }) => [
        { x: x + RECESS, y: 1.5, z: z + RECESS },
        { x: x - RECESS, y: 1.5, z: z - RECESS },
      ]),
  );
}

function closestWhileClimbing(flight: Flight, blocks: Block[]): number {
  let from = flight.poseAt(0);
  let closest = Infinity;
  for (let seconds = MOMENT; from.climbing; seconds += MOMENT) {
    const to = flight.poseAt(seconds);
    closest = Math.min(closest, gapAlong(from, to, blocks));
    from = to;
  }
  return closest;
}

function findCloseCalls(plan: Plan, starts: Point[]): Point[] {
  const blocks = wallBlocks(plan);
  const surroundings = surroundingsOf(plan, []);
  const arrival = planArrival(surroundings);
  return starts.filter((start) => {
    const room = Math.min(CAMERA_GAP, gapToBlocks(start, blocks));
    return room > 0 && closestWhileClimbing(flightFrom(surroundings, arrival, lookFrom(start)), blocks) <= room - 0.01;
  });
}

describe("climbing out over the walls", () => {
  it("keeps its distance from walls, doors and windows wherever it starts", () => {
    const closeCalls = TEST_HOMES.flatMap(({ name, plan }) =>
      findCloseCalls(plan, [...scatteredIn(plan), ...inWindowRecesses(plan)]).map((start) => ({ name, start })),
    );

    expect(closeCalls).toStrictEqual([]);
  });
});
