import { describe, expect, it } from "vitest";

import { rectangle } from "../draw/outline-around.ts";
import { sketchOfLevel } from "../draw/redraw-floors.ts";
import { findPathFault } from "../draw/trace-outline.ts";
import { roomsWithoutDoor } from "../draw/ways-in.ts";
import { describeWalls } from "../home/describe-walls.ts";
import { createSampleHome } from "../home/home.ts";
import type { OpenHome } from "../home/home.ts";
import { floorToArrange } from "../house/floor-to-arrange.ts";
import { isInside } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { performAction } from "./perform.ts";

type Call = [name: string, input: object];

const VIEW: OpenHome["view"] = { units: "m", sun: { on: false, settings: null } };
const BESIDE_LIVING_ROOM = rectangle({ x: -12.53, z: -1 }, { x: -8.53, z: 2 });
const TO_OFFICE: Call = ["change-rooms", { rooms: [{ id: "bedroom", kind: "office" }] }];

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

function addRoom(kind: string, name: string): OpenHome {
  const room = { name, kind, corners: BESIDE_LIVING_ROOM };
  return perform({ home: createSampleHome(), view: VIEW }, [["add-rooms", { rooms: [room] }]]);
}

function wallsOf({ home }: OpenHome, room: string): string[] {
  return describeWalls(home.house.ground)
    .filter(({ between }) => between.includes(room))
    .map(({ between, isOutside }) => `${between.find((one) => one !== room)} ${isOutside ? "outside" : "inside"}`)
    .toSorted();
}

function furnitureIn({ home: { house } }: OpenHome, corners: Spot[]): string[] {
  const { pieces } = floorToArrange(house, house.ground).onShow;
  return pieces
    .filter(({ at }) => isInside(at, corners))
    .flatMap((piece) => (piece.kind === "simple" ? piece.type : []));
}

function nudge(start: OpenHome, by: Spot, times: number): OpenHome {
  return perform(
    start,
    Array.from({ length: times }, () => ["move-room", { room: "bedroom", by }]),
  );
}

describe("adding a room to the sample house", () => {
  it("shares the wall, warns about the missing door, and follows the kind with its name and furniture", () => {
    const bedroom = addRoom("bedroom", "Bedroom");
    const office = perform(bedroom, [TO_OFFICE]);
    const plant = { item: { kind: "simple", type: "plant" }, at: { x: -10.5, z: 1.4 }, id: "plant" };
    const arranged = perform(bedroom, [["add-furniture", plant]]);

    expect(wallsOf(bedroom, "bedroom")).toStrictEqual([
      "living-room inside",
      "outside outside",
      "outside outside",
      "outside outside",
    ]);
    expect(roomsWithoutDoor(sketchOfLevel(bedroom.home.house.ground)).map(({ name }) => name)).toStrictEqual([
      "Bedroom",
    ]);
    expect(office.home.house.ground.placed.rooms.at(-1)?.name).toBe("Office");
    expect(furnitureIn(bedroom, BESIDE_LIVING_ROOM)).toContain("double-bed");
    expect(furnitureIn(office, BESIDE_LIVING_ROOM)).toContain("desk");
    expect(furnitureIn(perform(arranged, [TO_OFFICE]), BESIDE_LIVING_ROOM)).toContain("double-bed");
  });

  it("takes all walls along when the room moves away in small steps, and shares the wall again when it's back", () => {
    const before = addRoom("bedroom", "Bedroom");
    const away = nudge(before, { x: -0.05, z: 0.05 }, 8);
    const back = nudge(away, { x: 0.05, z: -0.05 }, 8);

    expect(wallsOf(away, "bedroom")).toStrictEqual(Array.from({ length: 4 }, () => "outside outside"));
    expect(describeWalls(back.home.house.ground)).toHaveLength(describeWalls(before.home.house.ground).length);
    expect(wallsOf(back, "bedroom")).toStrictEqual(wallsOf(before, "bedroom"));
  });

  it("puts walls around a terrace that becomes a room, and keeps a name that somebody typed", () => {
    const terrace = addRoom("outdoor", "Sun deck");
    const room = perform(terrace, [["change-rooms", { rooms: [{ id: "sun-deck", kind: "bedroom" }] }]]);

    expect(wallsOf(terrace, "sun-deck")).toStrictEqual(["living-room outside"]);
    expect(wallsOf(room, "sun-deck")).toHaveLength(4);
  });

  it("says which room is in the way of an outline, or that it crosses itself", () => {
    const sketch = sketchOfLevel(createSampleHome().house.ground);
    const corner = { x: -10, z: 0 };

    expect(findPathFault(sketch, [corner, { x: -7, z: 0 }])).toMatch(/Living room/u);
    expect(findPathFault(sketch, [corner, { x: -12, z: 0 }, { x: -12, z: 2 }, { x: -11, z: -2 }])).toMatch(/cross/u);
    expect(findPathFault(sketch, [corner, { x: -8.53, z: 0 }, { x: -8.53, z: 2 }])).toBeNull();
  });
});
