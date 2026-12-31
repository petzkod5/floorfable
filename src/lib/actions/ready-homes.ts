import { rectangle } from "../draw/outline-around.ts";
import type { Home } from "../home/home.ts";
import { createStarterHome } from "../home/starter-home.ts";
import type { Spot } from "../plan/geometry.ts";
import type { OpeningKind, RoomKind } from "../plan/schema.ts";
import { changeHome } from "./perform.ts";
import type { UndoableCall } from "./perform.ts";

type Sides = [left: number, top: number, right: number, bottom: number];
type RoomPlan = { name: string; kind: RoomKind; corners: Spot[] };
type OpeningPlan = { kind: OpeningKind; at: Spot; width?: number };
export type ReadyHome = { name: string; about: string; calls: UndoableCall[] };

const STUDIO: UndoableCall[] = [
  {
    name: "draw-floor",
    input: {
      floor: 0,
      name: "Ground floor",
      rooms: [
        room("Living room", "living", [-3.5, -2.6, 3.5, 1]),
        room("Hall", "hallway", [-3.5, 1, -1.5, 3]),
        room("Bathroom", "bathroom", [-1.5, 1, 0.7, 3]),
        room("Kitchen", "kitchen", [0.7, 1, 3.5, 3]),
      ],
    },
  },
  openings(0, [
    door(-2.5, 3),
    door(-2.5, 1),
    door(-1.5, 2),
    { kind: "passage", at: spot(2.1, 1), width: 1.8 },
    window(-1.8, -2.6),
    window(1.8, -2.6),
    window(2.2, 3),
  ]),
];

const TWO_BEDROOMS: UndoableCall[] = [
  {
    name: "draw-floor",
    input: {
      floor: 0,
      name: "Ground floor",
      rooms: [
        room("Living room", "living", [-5, -4, 0.6, 0.4]),
        room("Kitchen", "kitchen", [0.6, -4, 5, 0.4]),
        room("Hall", "hallway", [-5, 0.4, 5, 1.8]),
        room("Bedroom", "bedroom", [-5, 1.8, -1.2, 5.2]),
        room("Bathroom", "bathroom", [-1.2, 1.8, 1.2, 5.2]),
        room("Bedroom 2", "bedroom", [1.2, 1.8, 5, 5.2]),
      ],
    },
  },
  openings(0, [
    door(5, 1.1),
    door(-2.4, 0.4),
    { kind: "passage", at: spot(0.6, -1.8) },
    door(-2, 1.8),
    door(0, 1.8),
    door(2, 1.8),
    window(-3.6, -4),
    window(-1, -4),
    window(2.8, -4),
    window(-3.4, 5.2),
    window(3.4, 5.2),
  ]),
];

const SMALL_HOUSE: UndoableCall[] = [
  {
    name: "draw-floor",
    input: {
      floor: 0,
      name: "Ground floor",
      rooms: [
        room("Living room", "living", [-5, -4, -1.2, 4]),
        room("Hall", "hallway", [-1.2, -4, 1.2, 4]),
        room("Kitchen", "kitchen", [1.2, -1, 5, 4]),
        room("Bathroom", "bathroom", [1.2, -4, 5, -1]),
      ],
    },
  },
  {
    name: "draw-floor",
    input: {
      floor: 1,
      name: "Upstairs",
      rooms: [
        room("Bedroom", "bedroom", [-5, -4, -1.2, 0]),
        room("Bedroom 2", "bedroom", [-5, 0, -1.2, 4]),
        room("Landing", "hallway", [-1.2, -4, 1.2, 4]),
        room("Bedroom 3", "bedroom", [1.2, -1, 5, 4]),
        room("Bathroom", "bathroom", [1.2, -4, 5, -1]),
      ],
    },
  },
  openings(0, [
    door(0, 4),
    door(-1.2, 3.3),
    door(1.2, 3),
    door(1.2, -2.5),
    window(-5, -2),
    window(-5, 2),
    window(5, 1.5),
    window(5, -2.5),
  ]),
  openings(1, [
    door(-1.2, -3),
    door(-1.2, 3.2),
    door(1.2, 3),
    door(1.2, -3),
    window(-5, -2),
    window(-5, 2),
    window(5, 1.5),
    window(5, -2.5),
  ]),
  { name: "add-stairs", input: { floor: 0, path: [spot(-0.6, 2.5), spot(-0.6, -1.5)] } },
];

export const READY_HOMES: ReadyHome[] = [
  { name: "Studio flat", about: "One room, a kitchen and a bath", calls: STUDIO },
  { name: "Two-bedroom flat", about: "All on one floor", calls: TWO_BEDROOMS },
  { name: "Small house", about: "Two floors and three bedrooms", calls: SMALL_HOUSE },
];

export function buildReadyHome({ calls }: ReadyHome, start: Home = createStarterHome()): Home {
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

function room(name: string, kind: RoomKind, [left, top, right, bottom]: Sides): RoomPlan {
  return { name, kind, corners: rectangle(spot(left, top), spot(right, bottom)) };
}

function openings(floor: number, planned: OpeningPlan[]): UndoableCall {
  return { name: "add-openings", input: { floor, openings: planned } };
}

function door(x: number, z: number): OpeningPlan {
  return { kind: "door", at: spot(x, z) };
}

function window(x: number, z: number): OpeningPlan {
  return { kind: "window", at: spot(x, z) };
}

function spot(x: number, z: number): Spot {
  return { x, z };
}
