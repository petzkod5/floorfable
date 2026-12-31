import { describe, expect, it } from "vitest";

import { familyHome } from "../../test/sample-house.ts";
import { describeWalls } from "../home/describe-walls.ts";
import type { WallDescription } from "../home/describe-walls.ts";
import { makeHome } from "../home/home.ts";
import type { OpenHome } from "../home/home.ts";
import { describePaint } from "../home/paint-surfaces.ts";
import { floorToArrange } from "../house/floor-to-arrange.ts";
import { itemAt } from "../item-at.ts";
import { buildPlan } from "../plan/build.ts";
import type { Spot } from "../plan/geometry.ts";
import { savedPlanSchema } from "../plan/saved-plan.ts";
import { performAction } from "./perform.ts";

type Call = [name: string, input: object];
type Rooms = Record<string, Spot[] | undefined>;

const VIEW: OpenHome["view"] = { units: "m", sun: { on: false, settings: null } };
const DINING_TO_LIVING = { x: -6.4, z: -1.22 };
const LIVING_TO_OUTSIDE = { x: -8.53, z: 1.52 };
const LAUNDRY_TO_STUDY = { x: 1.07, z: 0.61 };

function openSample(hasMeasurements = true): OpenHome {
  const sample = familyHome();
  const floors = sample.floors.map((floor) => {
    const [across] = floor.raw.dimensions;
    const estimated = { ...floor.raw, dimensions: [], estimated_width_meters: across?.meters ?? null };
    const raw = hasMeasurements ? floor.raw : estimated;
    return { ...floor, raw, plan: buildPlan(raw) };
  });
  return { home: makeHome({ ...sample, floors }), view: VIEW };
}

function perform(start: OpenHome, calls: Call[]): OpenHome {
  let opened = start;
  for (const [name, input] of calls) {
    const outcome = performAction(opened, name, { floor: 0, ...input });
    if (outcome.kind !== "changed") {
      throw new Error(`${name} changed nothing: ${JSON.stringify(outcome)}`);
    }
    ({ opened } = outcome);
  }
  return opened;
}

function wallAt({ home }: OpenHome, at: Spot): WallDescription | undefined {
  return describeWalls(home.house.ground).find((wall) => Math.hypot(wall.at.x - at.x, wall.at.z - at.z) < 0.05);
}

function wallsBetween({ home }: OpenHome, ...rooms: string[]): WallDescription[] {
  return describeWalls(home.house.ground).filter(({ between }) => rooms.every((room) => between.includes(room)));
}

function roomsOf({ home }: OpenHome): Rooms {
  return Object.fromEntries(home.house.ground.placed.rooms.map(({ name, corners }) => [name, corners]));
}

function openingsOf({ home }: OpenHome): string[] {
  return home.house.ground.placed.walls.flatMap(({ start, end, openings }) =>
    openings.map(({ kind, from, to }) => {
      const along = (from + to) / 2 / Math.hypot(end.x - start.x, end.z - start.z);
      const [x, z] = [start.x + (end.x - start.x) * along, start.z + (end.z - start.z) * along];
      return `${kind} ${x.toFixed(2)} ${z.toFixed(2)} ${(to - from).toFixed(2)}`;
    }),
  );
}

function paintedOf({ home }: OpenHome, wanted: string): string[] {
  const painted = describePaint(home, home.house.ground, 0).filter(({ color }) => color !== null);
  return painted.filter(({ room }) => room === wanted).map(({ id }) => id);
}

describe("changing the walls of the sample house", () => {
  it("moves the wall between two rooms by 50 cm with its passage", () => {
    const before = openSample();
    const after = perform(before, [["move-wall", { at: DINING_TO_LIVING, by: { x: 0, z: 0.5 } }]]);
    const was = openingsOf(before);
    const is = openingsOf(after);

    expect(is.filter((one) => !was.includes(one))).toStrictEqual(["passage -6.40 -0.72 2.44"]);
    expect(is).toHaveLength(was.length);
    expect(Object.keys(roomsOf(before)).filter((name) => !isSameRoom(name, before, after))).toStrictEqual([
      "Dining room",
      "Living room",
    ]);
  });

  it.each([true, false])(
    "pushes an outside wall out by 2 m and moves nothing else, with printed measurements: %s",
    (hasMeasurements) => {
      const plain = openSample(hasMeasurements);
      const push = findWall(plain, "living-room", "outside", ({ start, end }) => Math.abs(start.x - end.x) < 0.1);
      const { house } = plain.home;
      const surfaces = describePaint(plain.home, house.ground, 0).map(({ id }) => id);
      const before = perform(plain, [
        ["remove-furniture", { id: itemAt(floorToArrange(house, house.ground).onShow.pieces, 0).id }],
        ["paint", { surfaces, color: "#9fb08c" }],
      ]);
      const after = perform(before, [["move-wall", { at: push.at, by: { x: -2, z: 0 } }]]);
      const isFarFrom = ({ start, end }: WallDescription): boolean =>
        [start, end].every(({ x }) => x > Math.max(push.start.x, push.end.x) + 0.5);
      const [walls, wallsAfter] = [before, after].map(({ home }) =>
        describeWalls(home.house.ground)
          .filter((wall) => isFarFrom(wall))
          .map((wall) => JSON.stringify(wall))
          .toSorted(),
      );

      expect(isSameRoom("Living room", before, after)).toBe(false);
      expect(after.home.floors.map(({ arrangement }) => arrangement)).toStrictEqual(
        before.home.floors.map(({ arrangement }) => arrangement),
      );
      expect(wallsAfter).toStrictEqual(walls);
      expect(paintedOf(after, "study")).toStrictEqual(paintedOf(before, "study"));
      expect(paintedOf(after, "living-room")).toHaveLength(paintedOf(before, "living-room").length);
      expect(paintedOf(after, "dining-room")).toHaveLength(paintedOf(before, "dining-room").length);
      expect([-1, 1].map((storey) => placedOn(after, storey))).toStrictEqual(
        [-1, 1].map((storey) => placedOn(before, storey)),
      );
    },
  );

  it("refuses what can't be built, and says why", () => {
    const home = openSample();
    const refused = [
      ["move-wall", { at: DINING_TO_LIVING, by: { x: 0, z: 9 } }],
      ["move-wall", { at: { x: 8.53, z: 0.91 }, by: { x: 100, z: 0 } }],
      ["add-wall", { from: { x: 0.3, z: 3 }, to: { x: 0.3, z: 4.27 } }],
      ["add-wall", { from: { x: -6, z: 4.27 }, to: { x: -8, z: 4.27 } }],
    ] satisfies Call[];

    expect(refused.map(([name, input]) => reasonFor(home, name, input))).toStrictEqual([
      expect.stringMatching(/overlap/u),
      null,
      expect.stringMatching(/window/u),
      expect.stringMatching(/already a wall/u),
    ]);
  });

  it("keeps what somebody chose about walls when the rooms change later", () => {
    const { x, z } = LAUNDRY_TO_STUDY;
    const chosenFirst = perform(openSample(), [
      ["add-wall", { from: { x: 1.5, z }, to: { x: 1.5, z: 2.5 } }],
      ["change-wall", { at: LIVING_TO_OUTSIDE, thickness: 0.4 }],
      ["change-wall", { at: { x, z }, isOutside: true }],
      ["remove-wall", { at: { x: -1.07, z } }],
    ]);
    const chosen = perform(saveAndOpen(chosenFirst), [
      ["move-wall", { at: { x, z }, by: { x: 0, z: 0.4 } }],
      ["move-wall", { at: LIVING_TO_OUTSIDE, by: { x: -1, z: 0 } }],
    ]);

    expect(wallAt(chosen, { x: 1.5, z: 1.76 })).toMatchObject({ length: 1.49, between: ["study", "study"] });
    expect(wallAt(chosen, { x, z: z + 0.4 })).toMatchObject({ isOutside: true, between: ["laundry", "study"] });
    expect(wallAt(chosen, { x: -9.53, z: 1.52 })).toMatchObject({ thickness: 0.4 });
    expect(wallsBetween(chosen, "powder-room", "study").filter(({ start, end }) => start.z === end.z)).toStrictEqual(
      [],
    );
  });

  it("gives a wall the length that was typed, and drags a corner with the walls that meet there", () => {
    const end = { x: -8.53, z: 4.27 };
    const longer = perform(openSample(), [["resize-wall", { at: { x: -6.4, z: 4.27 }, end, length: 5 }]]);
    const slanted = perform(openSample(), [["move-wall-end", { at: LIVING_TO_OUTSIDE, end, to: { x: -9.5, z: 5 } }]]);

    expect(findWall(longer, "living-room", "outside", ({ start }) => start.z === 4.27).length).toBeCloseTo(5);
    expect(roomsOf(slanted)["Living room"]?.some(({ x, z }) => Math.hypot(x + 9.5, z - 5) < 0.01)).toBe(true);
    expect(openingsOf(slanted)).toHaveLength(openingsOf(openSample()).length);
  });
});

function isSameRoom(name: string, before: OpenHome, after: OpenHome): boolean {
  return JSON.stringify(roomsOf(before)[name]) === JSON.stringify(roomsOf(after)[name]);
}

function findWall(
  home: OpenHome,
  room: string,
  other: string,
  isWanted: (wall: WallDescription) => boolean,
): WallDescription {
  return itemAt(
    wallsBetween(home, room, other).filter((wall) => isWanted(wall)),
    0,
  );
}

function placedOn({ home }: OpenHome, storey: number): unknown {
  const placed = home.house.levels.find((level) => level.storey === storey)?.placed;
  return [placed?.walls, placed?.rooms, placed?.stairs];
}

function reasonFor(opened: OpenHome, name: string, input: object): string | null {
  const outcome = performAction(opened, name, { floor: 0, ...input });
  return outcome.kind === "refused" ? outcome.refusal.message : null;
}

function saveAndOpen({ home, view }: OpenHome): OpenHome {
  const floors = home.floors.map((floor) => {
    const raw = savedPlanSchema.parse(floor.raw);
    return { ...floor, raw, plan: buildPlan(raw) };
  });
  return { home: makeHome({ ...home, floors }), view };
}
