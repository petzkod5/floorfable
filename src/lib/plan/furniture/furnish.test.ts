import { describe, expect, it } from "vitest";

import { EVAL_HOMES, SAMPLE_HOME } from "../../../test/furnished-homes.ts";
import { findFaults } from "../../../test/furniture-faults.ts";
import { around, rect } from "../../../test/homes.ts";
import type { Corner, Line } from "../../../test/homes.ts";
import { drawHome, roomInAnL, singleRoom } from "../../../test/turned-homes.ts";
import { lostRooms } from "../../../test/walk-about.ts";
import { itemAt } from "../../item-at.ts";
import { facing } from "../box.ts";
import { distance, isInside } from "../geometry.ts";
import type { Spot } from "../geometry.ts";
import type { Plan, Wall } from "../model.ts";
import { away } from "../path.ts";
import type { RoomKind } from "../schema.ts";
import type { FurnitureType, Piece } from "./catalog.ts";
import { furnish } from "./furnish.ts";

const FURNISHED: RoomKind[] = ["living", "dining", "kitchen", "bedroom", "bathroom", "laundry", "office"];
const LEFT_EMPTY: RoomKind[] = ["hallway", "closet", "garage", "outdoor", "other"];
const AGAINST_WALLS = new Set<FurnitureType>([
  "sofa",
  "television",
  "double-bed",
  "wardrobe",
  "bookcase",
  "fridge",
  "counter",
  "sink",
  "stove",
]);

const typesIn = ({ rooms }: Plan, pieces: Piece[], name: string) => {
  const room = rooms.find((candidate) => candidate.name === name);
  return pieces.filter(({ at }) => room !== undefined && isInside(at, room.corners)).map(({ type }) => type);
};

const problemsWith = (plan: Plan, pieces: Piece[]) => ({
  faults: findFaults(plan, pieces),
  lost: lostRooms(plan, pieces),
});
const NO_PROBLEMS = { faults: [], lost: [] };

const isInWall = (spot: Spot, { start, end, length, thickness }: Wall) => {
  const x = spot.x - start.x;
  const z = spot.z - start.z;
  const along = (x * (end.x - start.x) + z * (end.z - start.z)) / length;
  const across = Math.abs(x * (end.z - start.z) - z * (end.x - start.x)) / length;
  return along > 0 && along < length && across <= thickness / 2;
};

const standsAgainstWall = ({ at, angle, depth }: Piece, { walls }: Plan) => {
  const behind = away(at, facing(angle), -(depth / 2 + 0.05));
  return walls.some((wall) => isInWall(behind, wall));
};

const DOOR_WIDTH = 0.75;
const placesForDoor = (length: number) => [0.12, (length - DOOR_WIDTH) / 2, length - DOOR_WIDTH - 0.12];

const problemsInBathrooms = (name: string, needed: FurnitureType[][], [width, depth]: Corner) => {
  const corners = rect(0, 0, width, depth);
  const above = placesForDoor(width).map((from) => ({
    door: [from, 0, from + DOOR_WIDTH, 0] satisfies Line,
    window: [width / 2 - 0.4, depth, width / 2 + 0.4, depth] satisfies Line,
  }));
  const beside = placesForDoor(depth).map((from) => ({
    door: [0, from, 0, from + DOOR_WIDTH] satisfies Line,
    window: [width, depth / 2 - 0.4, width, depth / 2 + 0.4] satisfies Line,
  }));
  return [...above, ...beside].flatMap(({ door, window }) => {
    const plan = drawHome({
      walls: around(corners),
      doors: [door],
      windows: [window],
      rooms: [[name, "bathroom", ...corners]],
    });
    const pieces = furnish(plan);
    const types = pieces.map(({ type }) => type);
    const isRight = types.length === needed.length && needed.every((any) => any.some((type) => types.includes(type)));
    const problems = [...findFaults(plan, pieces), ...(isRight ? [] : [`holds ${types.join(", ") || "nothing"}`])];
    return problems.map((problem) => `${name}, ${width} by ${depth} m, door at ${door.join(" ")}: ${problem}`);
  });
};

describe("furnish", () => {
  it("gives every room of the sample what it needs", () => {
    const { plan, pieces } = SAMPLE_HOME;

    expect(typesIn(plan, pieces, "Bedroom 1")).toStrictEqual(
      expect.arrayContaining(["double-bed", "nightstand", "wardrobe"]),
    );
    expect(typesIn(plan, pieces, "Bedroom 2")).toStrictEqual(
      expect.arrayContaining(["double-bed", "nightstand", "wardrobe"]),
    );
    expect(typesIn(plan, pieces, "Bath")).toStrictEqual(expect.arrayContaining(["bathtub", "toilet", "washbasin"]));
    expect(typesIn(plan, pieces, "Living room")).toStrictEqual(
      expect.arrayContaining(["sofa", "coffee-table", "television", "armchair"]),
    );
    expect(typesIn(plan, pieces, "Kitchen")).toStrictEqual(
      expect.arrayContaining(["fridge", "sink", "stove", "counter", "table-for-four"]),
    );
    expect(typesIn(plan, pieces, "Hall")).toStrictEqual([]);
  });

  it("leaves walls, doors, windows and ways through clear in whole homes", () => {
    for (const { plan, pieces } of EVAL_HOMES) {
      expect(pieces.length).toBeGreaterThan(plan.rooms.length);
      expect(problemsWith(plan, pieces)).toStrictEqual(NO_PROBLEMS);
    }
  });

  it("leaves rooms such as hallways and garages empty", () => {
    expect(LEFT_EMPTY.flatMap((kind) => furnish(singleRoom(kind, [6, 6])))).toStrictEqual([]);
  });

  it("furnishes L-shaped rooms, straight or turned, without blocking anything", () => {
    const rooms = FURNISHED.flatMap((kind) => [0, 20].map((degrees) => ({ kind, degrees })));
    const results = rooms.map((room) => {
      const plan = roomInAnL(room.kind, room.degrees);
      const pieces = furnish(plan);
      return { ...room, isEmpty: pieces.length === 0, ...problemsWith(plan, pieces) };
    });

    expect(results).toStrictEqual(rooms.map((room) => ({ ...room, isEmpty: false, ...NO_PROBLEMS })));
  });

  it("leaves out whatever doesn't fit in a tiny room", () => {
    const sizes: Corner[] = [
      [0.9, 0.9],
      [1, 2],
      [1.2, 4],
    ];
    const rooms = FURNISHED.flatMap((kind) => sizes.map((size) => ({ kind, size })));
    const results = rooms.map((room) => {
      const plan = singleRoom(room.kind, room.size);
      return { ...room, ...problemsWith(plan, furnish(plan)) };
    });

    expect(results).toStrictEqual(rooms.map((room) => ({ ...room, ...NO_PROBLEMS })));
  });

  it("puts a toilet and a washbasin before a shower, which rooms with only a toilet never get", () => {
    const toilet: FurnitureType[][] = [["toilet"], ["washbasin"]];
    const bath: FurnitureType[][] = [...toilet, ["bathtub", "shower"]];

    expect([
      ...problemsInBathrooms("Bathroom", toilet, [1.5, 1.5]),
      ...problemsInBathrooms("Bathroom", toilet, [1.8, 1.8]),
      ...problemsInBathrooms("Bathroom", bath, [2.1, 2.4]),
      ...problemsInBathrooms("Bath/WC", bath, [2.4, 3.6]),
      ...problemsInBathrooms("Powder room", toilet, [2.4, 2.4]),
      ...problemsInBathrooms("1/2 Bath", toilet, [1.8, 2.1]),
      ...problemsInBathrooms("Guest WC", toilet, [2.4, 3.6]),
    ]).toStrictEqual([]);
  });

  it("keeps the way open through a living room too narrow for a sofa facing a television", () => {
    const plan = drawHome({
      walls: [...around(rect(0, 0, 11, 2.4)), [3, 0, 3, 2.4], [8, 0, 8, 2.4]],
      doors: [
        [3, 0.8, 3, 1.6],
        [8, 0.8, 8, 1.6],
      ],
      rooms: [
        ["Hall", "hallway", ...rect(0, 0, 3, 2.4)],
        ["Living room", "living", ...rect(3, 0, 8, 2.4)],
        ["Study", "office", ...rect(8, 0, 11, 2.4)],
      ],
    });
    const pieces = furnish(plan);

    expect(typesIn(plan, pieces, "Living room")).toContain("sofa");
    expect(problemsWith(plan, pieces)).toStrictEqual(NO_PROBLEMS);
  });

  it("protects a way through where a wall simply stops 45 cm short", () => {
    const plan = drawHome({
      walls: [...around(rect(0, 0, 7, 4)), [3.5, 0, 3.5, 3.45]],
      rooms: [
        ["Bedroom", "bedroom", ...rect(0, 0, 3.5, 4)],
        ["Office", "office", ...rect(3.5, 0, 7, 4)],
      ],
    });
    const pieces = furnish(plan);

    expect(typesIn(plan, pieces, "Bedroom")).toContain("double-bed");
    expect(lostRooms(plan, pieces)).toStrictEqual([]);
  });

  it.each([
    { home: "the sample", plan: SAMPLE_HOME.plan },
    { home: "a turned living room", plan: singleRoom("living", [5, 5], 30) },
  ])("turns the sofa to the television, and the backs of large pieces to a wall, in $home", ({ plan }) => {
    const pieces = furnish(plan);
    const sofa = itemAt(
      pieces.filter(({ type }) => type === "sofa"),
      0,
    );
    const screen = itemAt(
      pieces.filter(({ type }) => type === "television"),
      0,
    );
    const look = facing(sofa.angle);
    const ahead = (screen.at.x - sofa.at.x) * look.x + (screen.at.z - sofa.at.z) * look.z;
    const large = pieces.filter(({ type }) => AGAINST_WALLS.has(type));

    expect(ahead / distance(sofa.at, screen.at)).toBeGreaterThan(0.95);
    expect(large.filter((piece) => !standsAgainstWall(piece, plan))).toStrictEqual([]);
  });
});
