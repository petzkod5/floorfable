import { FURNITURE } from "./catalog.ts";
import type { FurnitureType, Size } from "./catalog.ts";

export type StandIn = { type: FurnitureType; sideBySide: number; size: Size };
type Candidate = { type: FurnitureType; repeats?: true; tallest?: number };

export const MOST_STRETCH = 2.2;
const TALLEST_BED = 1.2;

const SOFA: Candidate[] = [{ type: "sofa" }];
const ARMCHAIR: Candidate[] = [{ type: "armchair" }];
const PLAIN_TABLE: Candidate[] = [{ type: "coffee-table" }];
const CABINET: Candidate[] = [{ type: "sideboard", repeats: true }];

const CANDIDATES = new Map<string, Candidate[]>([
  ["sofa", SOFA],
  ["loveseat", SOFA],
  ["sectional", SOFA],
  ["futon", SOFA],
  ["outdoor-sofa", SOFA],
  ["armchair", ARMCHAIR],
  ["recliner", ARMCHAIR],
  ["outdoor-chair", ARMCHAIR],
  ["coffee-table", PLAIN_TABLE],
  ["side-table", PLAIN_TABLE],
  ["console-table", PLAIN_TABLE],
  ["dining-table", PLAIN_TABLE],
  ["desk", PLAIN_TABLE],
  ["table", PLAIN_TABLE],
  ["outdoor-table", PLAIN_TABLE],
  [
    "bed",
    [
      { type: "double-bed", tallest: TALLEST_BED },
      { type: "single-bed", tallest: TALLEST_BED },
    ],
  ],
  ["dresser", CABINET],
  ["tv-stand", CABINET],
  ["cabinet", CABINET],
  ["wardrobe", [{ type: "wardrobe", repeats: true }]],
  ["bookcase", [{ type: "bookcase", repeats: true }]],
  ["lamp", [{ type: "floor-lamp" }]],
]);

export function standInFor(category: string, size: Size): StandIn | null {
  const [best] = (CANDIDATES.get(category) ?? [])
    .map((candidate) => fit(candidate, size))
    .filter((standIn) => stretchOf(standIn) <= MOST_STRETCH)
    .toSorted((one, other) => widthOff(one) - widthOff(other));
  return best ?? null;
}

function fit({ type, repeats, tallest = Infinity }: Candidate, { width, depth, height }: Size): StandIn {
  const sideBySide = repeats ? Math.max(1, Math.round(width / FURNITURE[type].width)) : 1;
  return { type, sideBySide, size: { width: width / sideBySide, depth, height: Math.min(height, tallest) } };
}

function widthOff({ type, size }: StandIn): number {
  return Math.abs(size.width - FURNITURE[type].width);
}

function stretchOf({ type, size }: StandIn): number {
  const model = FURNITURE[type];
  const scales = [size.width / model.width, size.depth / model.depth, size.height / model.height];
  return Math.max(...scales) / Math.min(...scales);
}
