import { place } from "../../scripts/eval/cases.ts";
import type { Layout, Line, Point } from "../../scripts/eval/layouts.ts";
import { buildPlan } from "../lib/plan/build.ts";
import type { Plan } from "../lib/plan/model.ts";
import { box as rect } from "../lib/sample-sketch.ts";

export { box as rect } from "../lib/sample-sketch.ts";
export type { Line, Point as Corner } from "../../scripts/eval/layouts.ts";
type Home = Pick<Layout, "outer" | "rooms"> & Partial<Layout>;

const SCALE = { pixelsPerUnit: 100, margin: 0, metersPerUnit: 1, outerThickness: 0.2, innerThickness: 0.12 };

export function around(corners: Point[]): Line[] {
  return corners.map((corner, index) => [...corner, ...(corners[(index + 1) % corners.length] ?? corner)]);
}

export function buildHome(home: Home): Plan {
  return buildPlan(place({ inner: [], doors: [], windows: [], passages: [], ...home }, SCALE).plan);
}

export function threeRooms(doors: Line[]): Plan {
  return buildHome({
    outer: rect(0, 0, 10, 6),
    inner: [
      [3, 0, 3, 6],
      [7, 0, 7, 6],
    ],
    doors: [[3, 2, 3, 2.9], [7, 2, 7, 2.9], ...doors],
    rooms: [
      ["Hall", "hallway", ...rect(0, 0, 3, 6)],
      ["Living", "living", ...rect(3, 0, 7, 6)],
      ["Garage", "garage", ...rect(7, 0, 10, 6)],
    ],
  });
}

export function courtyard(gap: number, door: "end" | "side" = "end"): Plan {
  const left = 5 - gap / 2;
  const right = 5 + gap / 2;
  const mainRoom: Point[] = [
    [0, 0],
    [10, 0],
    [10, 4],
    [left, 4],
    [left, 8],
    [0, 8],
  ];
  const outline: Point[] = [
    [0, 0],
    [10, 0],
    [10, 8],
    [right, 8],
    [right, 4],
    [left, 4],
    [left, 8],
    [0, 8],
  ];
  const sideDoors: Line[] = [
    [left, 5.5, left, 6.4],
    [right, 5.5, right, 6.4],
  ];
  return buildHome({
    outer: outline,
    inner: [[right, 4, 10, 4]],
    windows: door === "end" ? [[left, 5, left, 6]] : [],
    doors: door === "end" ? [[4.6, 4, 5.4, 4]] : sideDoors,
    rooms: [
      ["Living", "living", ...mainRoom],
      ["Garage", "garage", ...rect(right, 4, 10, 8)],
    ],
  });
}
