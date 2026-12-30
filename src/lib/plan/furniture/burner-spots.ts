import type { Spot } from "../geometry.ts";
import { inches } from "./cabinets.ts";
import type { ShownAppliance, Size } from "./catalog.ts";

export type BurnerSpot = Spot & Pick<Size, "width" | "depth">;

export const BACK_PANEL = { height: inches(11), depth: inches(2.5), displayShare: 0.3 };

const THREE_ACROSS_FROM = inches(33);
const FOUR_ACROSS_FROM = inches(42);
const FROM_SIDE = 0.02;
const FROM_FRONT = 0.05;
const FROM_BACK = 0.04;
const ROWS = [0, 1];

export function burnerSpots({
  appliance,
  width,
  depth,
}: Pick<ShownAppliance, "appliance" | "width" | "depth">): BurnerSpot[] {
  const across = burnersAcross(width);
  const panel = appliance === "freestanding-range" ? BACK_PANEL.depth : 0;
  const back = -depth / 2 + panel + FROM_BACK;
  const cell = { width: (width - FROM_SIDE * 2) / across, depth: (depth / 2 - FROM_FRONT - back) / ROWS.length };
  return Array.from({ length: across }, (_, column) => column).flatMap((column) =>
    ROWS.map((row) => ({
      ...cell,
      x: -width / 2 + FROM_SIDE + cell.width * (column + 0.5),
      z: back + cell.depth * (row + 0.5),
    })),
  );
}

function burnersAcross(width: number): number {
  if (width < THREE_ACROSS_FROM) {
    return 2;
  }
  return width < FOUR_ACROSS_FROM ? 3 : 4;
}
