import { describe, expect, it } from "vitest";

import { around, buildHome, rect } from "../../../test/homes.ts";
import { SAMPLE_FLOORS } from "../../sample-house.ts";
import { buildPlan } from "../build.ts";
import { paintableRooms } from "./paintable-rooms.ts";
import { planPaintwork } from "./paintwork.ts";

const plan = buildHome({
  outer: around(rect(0, 0, 10, 6)),
  inner: [[4, 0, 4, 6]],
  doors: [
    [4, 2, 4, 2.9],
    [7, 6, 8, 6],
  ],
  windows: [
    [1, 0, 3, 0],
    [0, 2, 0, 4],
  ],
  rooms: [
    ["Bedroom 1", "bedroom", ...rect(0, 0, 4, 6)],
    ["Hall", "hallway", ...rect(4, 0, 10, 6)],
  ],
});

function namesIn(room: string, facing = 0) {
  return paintableRooms(plan, 0, facing)
    .find(({ name }) => name === room)
    ?.surfaces.map(({ name }) => name);
}

describe("paintableRooms", () => {
  it("names what tells the surfaces of a room apart, and only then the way they lie", () => {
    expect(namesIn("Hall")).toStrictEqual([
      "Outside wall, north",
      "Outside wall, east",
      "Wall with the door",
      "Wall to bedroom 1",
      "Ceiling",
      "Door frame to the outside",
      "Door frame to bedroom 1",
    ]);
    expect(namesIn("Bedroom 1", 90)).toContain("Wall with the window, east");
  });

  it("lists everything that can be pointed at, each by a name of its own", () => {
    for (const { raw, storey } of SAMPLE_FLOORS) {
      const floor = buildPlan(raw);
      const rooms = paintableRooms(floor, storey, 0);
      const { surfaces, sides } = planPaintwork(floor, storey);
      const frames = sides.flatMap(({ top, bottom, start, end }) => [top, bottom, start, end]);
      const pointedAt = [...surfaces, ...frames.filter((target) => target !== null)].map(({ at }) =>
        JSON.stringify(at),
      );
      const listed = new Set(rooms.flatMap((room) => room.surfaces.map(({ target }) => JSON.stringify(target.at))));
      const missing = pointedAt.filter((spot) => !listed.has(spot));
      const repeated = rooms.filter(
        (room) => new Set(room.surfaces.map(({ name }) => name)).size < room.surfaces.length,
      );

      expect({ missing, repeated }).toStrictEqual({ missing: [], repeated: [] });
    }
  });
});
