import { describe, expect, it } from "vitest";

import { gapToLine } from "../draw/spans.ts";
import { createSampleHome } from "../home/home.ts";
import type { OpenHome } from "../home/home.ts";
import { describePaint } from "../home/paint-surfaces.ts";
import { createStarterHome } from "../home/starter-home.ts";
import type { House } from "../house/house.ts";
import type { Room } from "../plan/model.ts";
import { performAction } from "./perform.ts";
import { READY_HOMES, buildReadyHome } from "./ready-homes.ts";

type Call = [name: string, input: object];

const VIEW: OpenHome["view"] = { units: "m", sun: { on: false, settings: null } };
const HALL = { name: "Hall", kind: "hallway", corners: rectangle(-1.2, -4, 1.2, 4) };
const LEFT = rectangle(-5, -4, -1.2, 4);
const STAIRS = { floor: 0, path: [spot(-0.6, 2.5), spot(-0.6, -1.5)] };

const GROUND_FLOOR = {
  floor: 0,
  name: "Ground floor",
  rooms: [
    HALL,
    { name: "Living room", kind: "living", corners: LEFT },
    { name: "Kitchen", kind: "kitchen", corners: rectangle(1.2, 0, 5, 4) },
    { name: "Bathroom", kind: "bathroom", corners: rectangle(1.2, -4, 5, 0) },
  ],
};
const UPPER_FLOOR = {
  floor: 1,
  name: "Upstairs",
  rooms: [HALL, { name: "Bedroom", kind: "bedroom", corners: LEFT }],
};
const HOUSE: Call[] = [
  ["draw-floor", GROUND_FLOOR],
  ["draw-floor", UPPER_FLOOR],
  ["add-openings", { floor: 0, openings: [door(0, 4), door(-1.2, 3.3), door(1.2, 2), door(1.2, -2), window(-5, 0)] }],
  ["add-openings", { floor: 1, openings: [door(-1.2, -3), window(-5, 0)] }],
  ["add-stairs", STAIRS],
];

function spot(x: number, z: number): { x: number; z: number } {
  return { x, z };
}

function rectangle(left: number, top: number, right: number, bottom: number): { x: number; z: number }[] {
  return [spot(left, top), spot(right, top), spot(right, bottom), spot(left, bottom)];
}

function door(x: number, z: number): object {
  return { kind: "door", at: spot(x, z) };
}

function window(x: number, z: number): object {
  return { kind: "window", at: spot(x, z) };
}

function perform(start: OpenHome, calls: Call[]): OpenHome {
  let opened = start;
  for (const [name, input] of calls) {
    const outcome = performAction(opened, name, input);
    if (outcome.kind !== "changed") {
      throw new Error(`${name} changed nothing: ${JSON.stringify(outcome)}`);
    }
    ({ opened } = outcome);
  }
  return opened;
}

function buildHouse(): OpenHome {
  return perform({ home: createStarterHome(), view: VIEW }, HOUSE);
}

function check(opened: OpenHome): unknown {
  const outcome = performAction(opened, "check-home", {});
  return outcome.kind === "answered" ? outcome.answer : outcome;
}

function linesOf({ levels }: House): number[][] {
  return levels.map(({ placed: { walls, rooms, stairs } }) =>
    [
      ...walls.flatMap(({ start, end, thickness, openings }) => [
        start.x,
        start.z,
        end.x,
        end.z,
        thickness,
        ...openings.flatMap(({ from, to }) => [from, to]),
      ]),
      ...rooms.flatMap(({ corners }) => corners.flatMap(({ x, z }) => [x, z])),
      ...stairs.flatMap(({ path }) => path.flatMap(({ x, z }) => [x, z])),
    ].map((meters) => Math.round(meters * 1000) + 0),
  );
}

function roomOn({ home }: OpenHome, floor: number, name: string): Room | undefined {
  return home.house.levels.at(floor)?.placed.rooms.find((room) => room.name === name);
}

function paintAll(house: OpenHome): OpenHome {
  const surfaces = describePaint(house.home, house.home.house.ground, 0).map(({ id }) => id);
  return perform(house, [["paint", { floor: 0, surfaces, color: "#9fb08c" }]]);
}

function unpaintedWalls({ home }: OpenHome): string[] {
  const surfaces = describePaint(home, home.house.ground, 0);
  return surfaces.filter(({ id, color }) => id.startsWith("wall") && color === null).map(({ id }) => id);
}

function isOutside({ home }: OpenHome, at: { x: number; z: number }): boolean {
  const { walls } = home.house.ground.placed;
  return walls.some(({ start, end, exterior }) => exterior && gapToLine({ start, end }, at) < 0.3);
}

function openingsAt({ home }: OpenHome, x: number): number {
  const walls = home.house.ground.placed.walls.filter(({ start, end }) => Math.hypot(start.x - x, end.x - x) < 0.3);
  return walls.flatMap(({ openings }) => openings).length;
}

function openingCounts({ home }: OpenHome): Record<"door" | "window" | "stairs", number>[] {
  return home.house.levels.map(({ placed: { walls, stairs } }) => {
    const kinds = walls.flatMap(({ openings }) => openings.map(({ kind }) => kind));
    const count = (wanted: string): number => kinds.filter((kind) => kind === wanted).length;
    return { door: count("door"), window: count("window"), stairs: stairs.length };
  });
}

function wallsOf({ home }: OpenHome, floor: number): unknown {
  return home.house.levels.at(floor)?.placed.walls;
}

function lampIn({ home }: OpenHome): { x: number; z: number } | undefined {
  const pieces = home.floors.find(({ storey }) => storey === 0)?.arrangement?.pieces ?? [];
  return pieces.find(({ id }) => id === "lamp")?.at;
}

describe("drawing a house", () => {
  it("builds two floors that people can walk through, and says what is wrong once a door goes", () => {
    const house = buildHouse();
    const closed = perform(house, [["remove-openings", { floor: 1, at: [spot(-1.2, -3)] }]]);

    expect(check(house)).toMatchObject({ passes: true, problems: [] });
    expect(check(closed)).toMatchObject({ passes: false, problems: [{ floor: 1, room: "bedroom" }] });
  });

  it("moves a wall between two rooms with its door, and leaves the other rooms and the floor above alone", () => {
    const before = buildHouse();
    const rooms = [
      { id: "kitchen", corners: rectangle(1.2, -1, 5, 4) },
      { id: "bathroom", corners: rectangle(1.2, -4, 5, -1) },
    ];
    const withDoor = perform(before, [["add-openings", { floor: 0, openings: [door(3, 0)] }]]);
    const after = perform(withDoor, [["change-rooms", { floor: 0, rooms }]]);
    const { walls } = after.home.house.ground.placed;
    const moved = walls.filter(({ start, end }) => Math.abs(start.z + 1) + Math.abs(end.z + 1) < 0.01);

    expect(moved.map(({ openings }) => openings.length)).toStrictEqual([1]);
    expect(roomOn(after, 0, "Living room")?.corners).toStrictEqual(roomOn(before, 0, "Living room")?.corners);
    expect(linesOf(after.home.house)[1]).toStrictEqual(linesOf(before.home.house)[1]);
    expect(check(after)).toMatchObject({ passes: true });
  });

  it("refuses rooms on top of each other and stairs through a wall", () => {
    const house = buildHouse();
    const pantry = { name: "Pantry", kind: "closet", corners: rectangle(3, 1, 6, 3) };
    const refused = [
      performAction(house, "add-rooms", { floor: 0, rooms: [pantry] }),
      performAction(house, "add-stairs", { floor: 0, path: [spot(3, 2), spot(-1, 2)] }),
    ];

    expect(refused.map(({ kind }) => kind)).toStrictEqual(["refused", "refused"]);
  });

  it("keeps every wall of a home from a plan where it was read when one of its floors is changed", () => {
    const sample: OpenHome = { home: createSampleHome(), view: VIEW };
    const renamed = perform(sample, [
      ["change-rooms", { floor: 0, rooms: [{ id: "living-room", name: "Library", kind: "office" }] }],
    ]);

    expect(roomOn(renamed, 1, "Library")?.kind).toBe("office");
    expect(linesOf(renamed.home.house)).toStrictEqual(linesOf(sample.home.house));
  });

  it("divides a room and joins it again with its outline, and keeps the paint on the walls that stay", () => {
    const before = paintAll(buildHouse());
    const divided = perform(before, [
      ["divide-room", { floor: 0, room: "living-room", from: spot(-5, 1), to: spot(-1.2, 1) }],
    ]);
    const joined = perform(divided, [["join-rooms", { floor: 0, rooms: ["living-room", "living-room-2"] }]]);

    expect(roomOn(divided, 0, "Living room 2")?.corners).toHaveLength(4);
    expect(unpaintedWalls(before)).toStrictEqual([]);
    expect(unpaintedWalls(divided)).toStrictEqual(["wall:-3.10:0.94", "wall:-3.10:1.06"]);
    expect(unpaintedWalls(joined)).toStrictEqual([]);
    expect(roomOn(joined, 0, "Living room")?.corners).toStrictEqual(roomOn(before, 0, "Living room")?.corners);
    expect(joined.home.house.ground.placed.walls).toHaveLength(before.home.house.ground.placed.walls.length);
  });

  it("joins rooms of different depths", () => {
    const joined = perform(buildHouse(), [["join-rooms", { floor: 0, rooms: ["kitchen", "hall"] }]]);

    expect(roomOn(joined, 0, "Hall")?.corners).toHaveLength(6);
  });

  it("takes a side room away with its furniture, turns its wall into an outside one and keeps the last room", () => {
    const lamp = { floor: 0, item: { kind: "simple", type: "plant" }, at: spot(1.7, 3.5), id: "lamp" };
    const house = perform(buildHouse(), [["add-furniture", lamp]]);
    const less = perform(house, [["remove-rooms", { floor: 0, rooms: ["kitchen"] }]]);
    const others = ["living-room", "bathroom", "hall"];

    expect(lampIn(house)).toBeDefined();
    expect(lampIn(less)).toBeUndefined();
    expect(isOutside(house, spot(1.2, 2))).toBe(false);
    expect(isOutside(less, spot(1.2, 2))).toBe(true);
    expect(performAction(less, "remove-rooms", { floor: 0, rooms: others }).kind).toBe("refused");
  });

  it("moves a room with its own openings and furniture, and copies it with its doors but without furniture", () => {
    const lamp = { floor: 0, item: { kind: "simple", type: "plant" }, at: spot(1.7, 3.5), id: "lamp" };
    const house = perform(buildHouse(), [
      ["add-openings", { floor: 0, openings: [window(5, 2)] }],
      ["add-furniture", lamp],
    ]);
    const moved = perform(house, [["move-room", { floor: 0, room: "kitchen", by: spot(4.4, 0) }]]);
    const copied = perform(house, [["copy-room", { floor: 0, room: "kitchen", by: spot(4.4, 0) }]]);
    const sides = [1.2, 5, 5.6, 9.4];

    expect(lampIn(moved)?.x).toBeCloseTo(6.1);
    expect(lampIn(copied)).toStrictEqual(spot(1.7, 3.5));
    expect([house, moved, copied].map((one) => sides.map((x) => openingsAt(one, x)))).toStrictEqual([
      [2, 1, 0, 0],
      [2, 0, 0, 1],
      [2, 1, 1, 1],
    ]);
  });

  it("copies a floor with its doors and windows, but without its stairs and its front door", () => {
    const house = perform(buildHouse(), [["remove-floor", { floor: 1 }]]);
    const copied = perform(house, [
      ["copy-floor", { floor: 0, to: 1, name: "Upstairs" }],
      ["add-stairs", STAIRS],
      ["copy-floor", { floor: 1, to: 2, name: "Attic" }],
    ]);

    expect(openingCounts(house)).toStrictEqual([{ door: 4, window: 1, stairs: 0 }]);
    expect(openingCounts(copied)).toStrictEqual([
      { door: 4, window: 1, stairs: 1 },
      { door: 3, window: 1, stairs: 1 },
      { door: 3, window: 1, stairs: 0 },
    ]);
    expect(performAction(copied, "copy-floor", { floor: 0, to: 1, name: "Again" }).kind).toBe("refused");
  });

  it("takes a floor out from between two others and puts one back there, with every wall in its place", () => {
    const house = perform(buildHouse(), [
      ["copy-floor", { floor: 1, to: 2, name: "Attic" }],
      ["add-stairs", { ...STAIRS, floor: 1 }],
    ]);
    const without = perform(house, [["remove-floor", { floor: 1 }]]);
    const joined = perform(without, [["add-stairs", STAIRS]]);
    const refilled = perform(joined, [["draw-floor", UPPER_FLOOR]]);

    expect(without.home.house.levels.map(({ storey }) => storey)).toStrictEqual([0, 2]);
    expect(openingCounts(without).map(({ stairs }) => stairs)).toStrictEqual([0, 0]);
    expect(joined.home.house.stairs).toHaveLength(1);
    expect(refilled.home.house.levels.map(({ storey }) => storey)).toStrictEqual([0, 1, 2]);
    expect(openingCounts(refilled).map(({ stairs }) => stairs)).toStrictEqual([0, 0, 0]);
    expect([wallsOf(refilled, 0), wallsOf(refilled, -1)]).toStrictEqual([wallsOf(house, 0), wallsOf(house, -1)]);
  });

  it("offers homes to begin with in which people can reach every room", () => {
    const checked = READY_HOMES.map((ready) => check({ home: buildReadyHome(ready), view: VIEW }));

    expect(checked).toMatchObject(READY_HOMES.map(() => ({ passes: true, problems: [] })));
  });
});
