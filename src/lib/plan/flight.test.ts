import { describe, expect, it } from "vitest";

import { WALKING_FOV } from "../../test/flights.ts";
import { FLOWN_HOMES } from "../../test/flown-homes.ts";
import { itemAt } from "../item-at.ts";
import type { FlightPose, Pose } from "./flight.ts";
import type { FrontDoor } from "./front-doors.ts";
import { isInside } from "./geometry.ts";
import type { Spot } from "./geometry.ts";
import type { Plan } from "./model.ts";
import type { Point } from "./path.ts";
import { EYE_HEIGHT } from "./walk.ts";
import { gapToBlocks, CAMERA_GAP, wallBlocks } from "./wall-gaps.ts";
import { WALL_HEIGHT } from "./walls.ts";

const POSE_KEYS = ["x", "y", "z", "heading", "pitch", "fov"] as const;

const largestDifference = (one: Pose, other: Pose) =>
  Math.max(...POSE_KEYS.map((key) => Math.abs(one[key] - other[key])));
const belowWallTops = (poses: FlightPose[]) => poses.filter(({ climbing, y }) => !climbing && y < WALL_HEIGHT);
const depthInside = ({ middle, inward }: FrontDoor, { x, z }: Point) =>
  (x - middle.x) * inward.x + (z - middle.z) * inward.z;
const isIndoors = ({ rooms }: Plan, point: Point) =>
  rooms.some(({ kind, corners }) => kind !== "outdoor" && isInside(point, corners));

const throughDoor = FLOWN_HOMES.flatMap(({ name, plan, flights }) =>
  flights.flatMap(({ arrival: { door }, poses }) => (door ? [{ name, plan, door, poses }] : [])),
);
const fromAbove = FLOWN_HOMES.flatMap(({ name, plan, flights }) =>
  flights.filter(({ arrival }) => !arrival.door).map(({ arrival, poses }) => ({ name, plan, arrival, poses })),
);

const roomAround = ({ rooms }: Plan, spot: Spot) =>
  itemAt(
    rooms.filter(({ corners }) => isInside(spot, corners)),
    0,
  );

describe("flying in", () => {
  it("starts where the camera is and ends on your feet", () => {
    for (const { from, arrival, poses } of FLOWN_HOMES.flatMap(({ flights }) => flights)) {
      const { at, heading } = arrival;
      const end = itemAt(poses, -1);
      const landing = { x: at.x, y: EYE_HEIGHT, z: at.z, heading: end.heading, pitch: 0, fov: WALKING_FOV };

      expect(largestDifference(itemAt(poses, 0), from)).toBeLessThan(0.000005);
      expect(largestDifference(end, landing)).toBeLessThan(0.005);
      expect(Math.cos(end.heading - heading)).toBeGreaterThan(0.995);
    }
  });

  it("stays clear of every wall once it's over them, down to the last step", () => {
    const tooClose = FLOWN_HOMES.filter(({ plan, flights }) => {
      const blocks = wallBlocks(plan);
      const inTheAir = flights.flatMap(({ poses }) => poses.filter(({ climbing }) => !climbing));
      return inTheAir.some((pose) => gapToBlocks(pose, blocks) <= CAMERA_GAP - 0.01);
    });

    expect(tooClose.map(({ name }) => name)).toStrictEqual([]);
  });
});

describe("coming in", () => {
  it("goes through the front door, level, and never drops through a ceiling", () => {
    for (const { plan, door, poses } of throughDoor) {
      const low = belowWallTops(poses);
      const doorway = low.findIndex((pose) => depthInside(door, pose) >= 0);
      const crossing = itemAt(low, doorway);

      expect(depthInside(door, itemAt(low, 0))).toBeLessThan(0);
      expect(isIndoors(plan, itemAt(low, 0))).toBe(false);
      expect(doorway).toBeGreaterThan(0);
      expect(crossing.y).toBeCloseTo(EYE_HEIGHT);
      expect(Math.hypot(crossing.x - door.middle.x, crossing.z - door.middle.z)).toBeLessThan(0.05);
      expect(low.slice(doorway).every((pose) => depthInside(door, pose) >= 0)).toBe(true);
    }
  });

  it("comes straight down into the room when there's no way in", () => {
    for (const { plan, arrival, poses } of fromAbove) {
      const { corners } = roomAround(plan, arrival.at);

      expect(belowWallTops(poses).every((pose) => isInside(pose, corners))).toBe(true);
    }
  });
});
