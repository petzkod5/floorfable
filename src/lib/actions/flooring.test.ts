import { describe, expect, it } from "vitest";

import { familyHome } from "../../test/sample-house.ts";
import type { Home } from "../home/home.ts";
import { areasIn, finishAt, floorPlaceOf } from "../plan/flooring/flooring.ts";
import type { UndoableCall } from "./perform.ts";
import { changeHome } from "./perform.ts";

const TILE = { material: "tile", color: "#232527" } as const;
const CROSSED = [
  { x: 1, z: 1 },
  { x: 4, z: 3 },
  { x: 4, z: 1 },
  { x: 1, z: 3 },
];
const WOOD = { material: "wood", color: "#5a3d2b" } as const;

function addArea(id: string, [left, right]: [number, number]): UndoableCall {
  const corners = [
    { x: left, z: 1 },
    { x: right, z: 1 },
    { x: right, z: 3 },
    { x: left, z: 3 },
  ];
  return { name: "add-flooring-area", input: { floor: 0, id, corners, ...TILE } };
}

function leftOfAreas({ flooring }: Home): Record<string, number> {
  return Object.fromEntries(
    areasIn(flooring).map(({ id, corners }) => [id, Math.round(Math.min(...corners.map(({ x }) => x)))]),
  );
}

function perform(start: Home, calls: UndoableCall[]): Home {
  let home = start;
  for (const call of calls) {
    const outcome = changeHome(home, call);
    if (outcome.refusal) {
      throw new Error(outcome.refusal.message);
    }
    ({ home } = outcome);
  }
  return home;
}

function floorsOf({ house: { ground }, flooring }: Home): Record<string, string | null> {
  return Object.fromEntries(
    ground.plan.rooms.flatMap((room) => {
      const finish = finishAt(flooring, floorPlaceOf(room, ground.storey));
      return finish ? [[room.name, finish.material]] : [];
    }),
  );
}

describe("laying floors", () => {
  it("follows a room that is divided or moved, takes the larger of two joined rooms, and goes with a removed one", () => {
    const laid = perform(familyHome(), [
      { name: "lay-floor", input: { floor: 0, rooms: ["living-room", "garage"], ...WOOD } },
      { name: "lay-floor", input: { floor: 0, rooms: ["dining-room"], ...TILE } },
    ]);
    const divided = perform(laid, [
      {
        name: "divide-room",
        input: { floor: 0, room: "living-room", from: { x: -8.53, z: 1.5 }, to: { x: -4.27, z: 1.5 } },
      },
      { name: "remove-rooms", input: { floor: 0, rooms: ["garage"] } },
    ]);
    const joined = perform(laid, [
      { name: "join-rooms", input: { floor: 0, rooms: ["dining-room", "living-room"] } },
      { name: "move-room", input: { floor: 0, room: "garage", by: { x: 3, z: 0 } } },
    ]);

    expect(floorsOf(divided)).toStrictEqual({ "Living room": "wood", "Living room 2": "wood", "Dining room": "tile" });
    expect(divided.flooring).toHaveLength(3);
    expect(floorsOf(joined)).toStrictEqual({ "Living room": "wood", Garage: "wood" });
    expect(joined.flooring).toHaveLength(2);
  });

  it("moves an area with the one room it lies in, leaves one that lies across two, and refuses one that crosses itself", () => {
    const laid = perform(familyHome(), [addArea("inside", [4, 6]), addArea("across", [1, 4])]);
    const moved = perform(laid, [{ name: "move-room", input: { floor: 0, room: "garage", by: { x: 3, z: 0 } } }]);
    const outcome = changeHome(laid, {
      name: "change-flooring-area",
      input: { floor: 0, area: "across", corners: CROSSED },
    });

    expect(leftOfAreas(moved)).toStrictEqual({ inside: 7, across: 1 });
    expect(outcome.refusal?.message).toContain("would cross itself");
  });
});
