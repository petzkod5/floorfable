import { describe, expect, it } from "vitest";

import { homeWithBasementDoors, waysOut } from "../../test/basement-doors.ts";
import { inFeet, levelsOf, sampleHouse } from "../../test/sample-house.ts";
import { itemAt } from "../item-at.ts";
import { boundsOf, centroidOf } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { SAMPLE_ROOF } from "../sample-house.ts";
import type { Face } from "./faces.ts";
import { furnishHouse } from "./furnish-house.ts";
import { changeRoofs } from "./house.ts";
import { isFloorAt, STOREY_HEIGHT } from "./level.ts";
import { heightOn } from "./ramps.ts";
import { rimOf } from "./shell.ts";

const house = sampleHouse();
const { basement, main, upstairs } = levelsOf(house);

function highestOver(faces: Face[], { x, z }: Spot): number {
  const heights = faces
    .filter((face) => {
      const across = face.map((corner) => corner.x);
      const down = face.map((corner) => corner.z);
      return Math.min(...across) <= x && Math.max(...across) >= x && Math.min(...down) <= z && Math.max(...down) >= z;
    })
    .flatMap((face) => face.map(({ y }) => y));
  return Math.max(-Infinity, ...heights);
}

function isOver(face: Face, corners: Spot[]): boolean {
  const first = boundsOf(face);
  const second = boundsOf(corners);
  const isAcross = first.left < second.right && first.right > second.left;
  return isAcross && first.top < second.bottom && first.bottom > second.top;
}

const openedUp = sampleHouse((plan) => ({
  ...plan,
  rooms: plan.rooms.map((room) => ({ ...room, name: room.name.replace("Bedroom 3", "Open to below") })),
}));

describe("buildHouse", () => {
  it("puts floors above each other, however each was placed on its page", () => {
    const corner = itemAt(main.placed.walls, 0).start;

    for (const level of [basement, upstairs]) {
      const [first] = level.placed.walls;

      expect(first?.start.x).toBeCloseTo(corner.x, 1);
      expect(first?.start.z).toBeCloseTo(corner.z, 1);
    }

    expect([basement.base, main.base, upstairs.base]).toStrictEqual([-STOREY_HEIGHT, 0, STOREY_HEIGHT]);
  });

  it("joins every floor with stairs, and says so when it can't", () => {
    const apart = sampleHouse((plan) => ({ ...plan, stairs: [] }));

    expect(house.warnings).toStrictEqual([]);
    expect(apart.warnings).toHaveLength(2);
    expect(apart.warnings.join(" ")).toContain("between Main floor and Upstairs");
  });

  it("opens the floor above a stair only where someone needs the headroom", () => {
    expect(isFloorAt(upstairs, inFeet(15.8, 14))).toBe(false);
    expect(isFloorAt(upstairs, inFeet(15.8, 23.5))).toBe(true);
    expect(isFloorAt(upstairs, inFeet(20, 14))).toBe(true);
  });

  it("leaves a gap where a room is open to the one below", () => {
    expect(isFloorAt(levelsOf(openedUp).upstairs, inFeet(7, 21))).toBe(false);
    expect(isFloorAt(upstairs, inFeet(7, 21))).toBe(true);
  });

  it("opens the ground in front of every basement door, also in the notch of an L-shaped room", () => {
    const { levels, ground } = homeWithBasementDoors();
    const inFront = waysOut(itemAt(levels, 0)).map(({ from, way }) => ({ x: from.x + way.x, z: from.z + way.z }));

    expect(inFront.filter((spot) => isFloorAt(ground, spot))).toStrictEqual([]);
  });

  it("lets no wall or porch beam reach the surface of the floor above", () => {
    const underneath = [...rimOf(main), ...house.roofs.trim];

    expect(underneath.filter((face) => face.every(({ y }) => y === upstairs.base))).toStrictEqual([]);
  });

  it("covers every room and the porch with a roof or the floor above", () => {
    const rooms = [...main.placed.rooms, ...upstairs.placed.rooms];
    const bare = rooms.filter(({ corners }) => highestOver(house.roofs.shingles, centroidOf(corners)) < STOREY_HEIGHT);

    expect(bare).toStrictEqual([]);
    expect(highestOver(house.roofs.shingles, inFeet(-10, 14))).toBe(-Infinity);
  });

  it("keeps the roofs of the main floor out of the rooms above", () => {
    const { shingles, trim, walls } = house.roofs;
    const lower = [...shingles, ...trim, ...walls].filter((face) => face.every(({ y }) => y < upstairs.base + 2));
    const indoors = lower.filter((face) => upstairs.placed.rooms.some(({ corners }) => isOver(face, corners)));

    expect(lower.length).toBeGreaterThan(0);
    expect(indoors).toStrictEqual([]);
  });

  it("puts on another roof without touching the floors", () => {
    const flat = changeRoofs(house, { ...SAMPLE_ROOF, shape: "flat" });

    expect(flat.levels).toBe(house.levels);
    expect(flat.height).toBeLessThan(house.height);
    expect(changeRoofs(flat, SAMPLE_ROOF)).toStrictEqual(house);
  });

  it("keeps furniture off the stairs, above and below", () => {
    const [, pieces = []] = furnishHouse(house);
    const ramps = house.stairs.filter(({ bottom }) => bottom === 0).flatMap((stair) => stair.ramps);
    const onStairs = pieces.filter(({ at }) => ramps.some((ramp) => heightOn(ramp, at) !== null));

    expect(pieces.length).toBeGreaterThan(5);
    expect(onStairs).toStrictEqual([]);
  });
});
