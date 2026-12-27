import { describe, expect, it } from "vitest";

import { createSampleHome } from "../home/home.ts";
import type { OpenHome } from "../home/home.ts";
import { createStarterHome } from "../home/starter-home.ts";
import type { House } from "../house/house.ts";
import type { Room } from "../plan/model.ts";
import { performAction } from "./perform.ts";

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
});
