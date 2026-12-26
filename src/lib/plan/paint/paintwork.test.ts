import { describe, expect, it } from "vitest";

import { around, buildHome, rect } from "../../../test/homes.ts";
import { itemAt } from "../../item-at.ts";
import { samplePlan } from "../../sample.ts";
import { buildPlan } from "../build.ts";
import { distance } from "../geometry.ts";
import type { Plan } from "../model.ts";
import { wallPieces } from "../walls.ts";
import type { WallPiece } from "../walls.ts";
import { planPaintwork } from "./paintwork.ts";
import { isOnStretch } from "./surfaces.ts";

const SIDES_OF_FRAME = { window: 4, door: 3, passage: 3 };
const CENTER = { x: 5, z: 3 };

function surfaceSeenAt(plan: Plan, [x, z]: [number, number], [facingX, facingZ]: [number, number]) {
  const spot = { x: x - CENTER.x, z: z - CENTER.z };
  const facing = { x: facingX, z: facingZ };
  return planPaintwork(plan).surfaces.find(({ stretches }) =>
    stretches.some((stretch) => isOnStretch(spot, facing, stretch)),
  );
}

const rooms = buildHome({
  outer: around(rect(0, 0, 10, 6)),
  inner: [
    [0, 3, 10, 3],
    [4, 0, 4, 3],
  ],
  rooms: [
    ["Study", "office", ...rect(0, 0, 4, 3)],
    ["Bedroom", "bedroom", ...rect(4, 0, 10, 3)],
    ["Living", "living", ...rect(0, 3, 10, 6)],
  ],
});

const areaOf = (blocks: WallPiece[]) =>
  blocks.reduce((sum, { from, to, bottom, top }) => sum + (to - from) * (top - bottom), 0);

describe("planPaintwork", () => {
  it("gives each room its own side of a shared wall", () => {
    const inStudy = surfaceSeenAt(rooms, [2, 2.94], [0, -1]);
    const inBedroom = surfaceSeenAt(rooms, [7, 2.94], [0, -1]);
    const inLiving = surfaceSeenAt(rooms, [2, 3.06], [0, 1]);

    const spots = [inStudy, inBedroom, inLiving].map((surface) => JSON.stringify(surface?.at));

    expect(new Set(spots).size).toBe(3);
    expect(inStudy).toBeDefined();
    expect(inBedroom).toBeDefined();
    expect(inLiving?.stretches).toHaveLength(1);
  });

  it("leaves the outside of the home alone", () => {
    expect(surfaceSeenAt(rooms, [2, 0.1], [0, 1])).toBeDefined();
    expect(surfaceSeenAt(rooms, [2, -0.1], [0, -1])).toBeUndefined();
    expect(planPaintwork(rooms).surfaces).toHaveLength(12);
  });

  it("treats a wall traced in two pieces as one, unless a wall stands between them", () => {
    const pieces = buildHome({
      outer: around(rect(0, 0, 10, 6)),
      inner: [
        [0, 3, 4, 3],
        [4, 3, 10, 3],
        [4, 0, 4, 3],
      ],
      rooms: [
        ["Study", "office", ...rect(0, 0, 4, 3)],
        ["Bedroom", "bedroom", ...rect(4, 0, 10, 3)],
        ["Living", "living", ...rect(0, 3, 10, 6)],
      ],
    });
    const spots = planPaintwork(pieces).surfaces.filter(({ stretches }) => stretches.length > 1);

    expect(spots).toHaveLength(1);
    expect(planPaintwork(pieces).surfaces).toHaveLength(12);
  });

  it("paints the end of a wall that shows at a corner with the side it lies in", () => {
    const closet = buildHome({
      outer: around(rect(0, 0, 10, 6)),
      inner: [
        [3, 0, 3, 2],
        [3, 2, 0, 2],
      ],
      rooms: [
        ["Closet", "closet", ...rect(0, 0, 3, 2)],
        ["Living", "living", [3, 0], [10, 0], [10, 6], [0, 6], [0, 2], [3, 2]],
      ],
    });
    const { sides } = planPaintwork(closet);
    const tips = sides.flatMap(({ start, end }) => [start, end]).map((surface) => surface?.at);

    expect(tips).toContainEqual(surfaceSeenAt(closet, [3.06, 1], [1, 0])?.at);
    expect(tips).toContainEqual(surfaceSeenAt(closet, [1, 2.06], [0, 1])?.at);
  });

  it("names what is painted after its room", () => {
    expect(surfaceSeenAt(rooms, [2, 2.94], [0, -1])?.name).toBe("Study wall");
    expect(surfaceSeenAt(rooms, [2, 3.06], [0, 1])?.name).toBe("Living wall");
  });

  it("gives every opening one frame, on all the sides that face into it", () => {
    const plan = buildPlan(samplePlan);
    const { sides } = planPaintwork(plan);
    for (const wall of plan.walls) {
      const frames = sides
        .filter((block) => block.wall === wall)
        .flatMap(({ start, end, top, bottom }) => [start, end, top, bottom])
        .filter((target) => target?.at.part === "frame");
      const sidesOf = wall.openings.map(({ kind }) => SIDES_OF_FRAME[kind]);

      expect(new Set(frames.map((target) => JSON.stringify(target?.at))).size).toBe(wall.openings.length);
      expect(frames).toHaveLength(sidesOf.reduce((sum, count) => sum + count, 0));
    }
  });

  it("keeps every wall whole and gives each block its sides", () => {
    const plan = buildPlan(samplePlan);
    const { walls, sides } = planPaintwork(plan);
    const solid = (index: number) =>
      wallPieces(itemAt(plan.walls, index)).filter(({ material }) => material === "wall");

    expect(sides).toHaveLength(walls.flatMap(({ blocks }) => blocks).length);

    for (const [index, { blocks }] of walls.entries()) {
      expect(areaOf(blocks)).toBeCloseTo(areaOf(solid(index)), 6);
    }
  });

  it("puts every surface at a spot of its own that stays put", () => {
    const first = planPaintwork(buildPlan(samplePlan)).surfaces.map(({ at }) => at);
    const second = planPaintwork(buildPlan(samplePlan)).surfaces.map(({ at }) => at);
    const gaps = first.flatMap((spot, index) => first.slice(index + 1).map((other) => distance(spot, other)));

    expect(second).toStrictEqual(first);
    expect(Math.min(...gaps)).toBeGreaterThan(0.05);
  });
});
