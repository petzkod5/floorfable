import { buildHouse } from "../lib/house/house.ts";
import type { House } from "../lib/house/house.ts";
import type { Opening, Plan } from "../lib/plan/model.ts";
import { EVAL_HOMES } from "./furnished-homes.ts";
import { around, buildHome, rect } from "./homes.ts";
import type { Line } from "./homes.ts";
import { sampleHouse } from "./sample-house.ts";

const STEPS = Array.from({ length: 16 }, (_, index) => index * 0.06);

export function homesWithAwkwardDoors(): House[] {
  return [
    sampleHouse(withDoorBesideStairs),
    ...EVAL_HOMES.map(({ plan }) => asHouse(plan)),
    ...STEPS.map((step) => asHouse(doorsPastCorners(step))),
  ];
}

function asHouse(plan: Plan): House {
  return buildHouse([{ name: "Main floor", storey: 0, plan }]);
}

function doorsPastCorners(step: number): Plan {
  const window: Line = [6.4 + step, 6, 7.4 + step, 6];
  return buildHome({
    outer: around(rect(0, 0, 10, 6)),
    inner: [
      [0, 3, 10, 3],
      [5, 0, 5, 3],
    ],
    doors: [
      [4.2 + step, 3, 5 + step, 3],
      [5, 2.1 + step, 5, 2.9 + step],
      [5.5, 6, 6.35, 6],
      [step, 0, step + 0.9, 0],
    ],
    windows: [window],
    rooms: [
      ["Study", "office", ...rect(0, 0, 5, 3)],
      ["Bath", "bathroom", ...rect(5, 0, 10, 3)],
      ["Living", "living", ...rect(0, 3, 10, 6)],
    ],
  });
}

function withDoorBesideStairs(plan: Plan, storey: number): Plan {
  const walls = plan.walls.map((wall) => {
    const isBesideStairs = storey === 1 && !wall.exterior && wall.length > 8 && wall.openings.length === 2;
    const door: Opening = { kind: "door", from: 4.5, to: 5.4 };
    return isBesideStairs ? { ...wall, openings: [wall.openings[0] ?? door, door, wall.openings[1] ?? door] } : wall;
  });
  return { ...plan, walls };
}
