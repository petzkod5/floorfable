import { itemAt } from "../../../lib/item-at.ts";
import { BASINS, basinSpots } from "../../../lib/plan/furniture/vanities.ts";
import type { BasinShape, Vanity } from "../../../lib/plan/furniture/vanities.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Cabinet } from "./surfaces.ts";

const QUARTER_TURN = Math.PI / 2;
const STEPS_AROUND_CORNER: Record<BasinShape, number> = { oval: 6, rectangular: 4 };
const CORNERS: Spot[] = [
  { x: 1, z: 1 },
  { x: -1, z: 1 },
  { x: -1, z: -1 },
  { x: 1, z: -1 },
];
const SAME_SPOT = 1e-6;

export function basinOutline(shape: BasinShape, wider = 0): Spot[] {
  const { width, depth, corner } = BASINS[shape];
  const steps = STEPS_AROUND_CORNER[shape];
  const spots = CORNERS.flatMap((side, quarter) =>
    Array.from({ length: steps + 1 }, (_, step) => {
      const turn = (quarter + step / steps) * QUARTER_TURN;
      return {
        x: side.x * (width / 2 - corner.x) + (corner.x + wider) * Math.cos(turn),
        z: side.z * (depth / 2 - corner.z) + (corner.z + wider) * Math.sin(turn),
      };
    }),
  );
  return spots.filter((spot, index) => !isSameSpot(spot, itemAt(spots, index - 1)));
}

export function basinOpenings({ size, vanity }: Pick<Cabinet, "size" | "vanity">): Spot[][] {
  return vanity ? basinSpots(size, vanity).map((spot) => openingAt(spot, vanity)) : [];
}

function openingAt(spot: Spot, { basin }: Vanity): Spot[] {
  return basinOutline(basin).map(({ x, z }) => ({ x: x + spot.x, z: z + spot.z }));
}

function isSameSpot(one: Spot, other: Spot): boolean {
  return Math.abs(one.x - other.x) < SAME_SPOT && Math.abs(one.z - other.z) < SAME_SPOT;
}
