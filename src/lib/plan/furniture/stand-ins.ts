import { FURNITURE, isLamp } from "./catalog.ts";
import type { FurnitureType, ProductLook, Size } from "./catalog.ts";

export const MOST_STRETCH = 2.2;

const STAND_INS = new Map<string, FurnitureType>([
  ["sofa", "sofa"],
  ["loveseat", "sofa"],
  ["sectional", "sofa"],
  ["futon", "sofa"],
  ["outdoor-sofa", "sofa"],
  ["armchair", "armchair"],
  ["recliner", "armchair"],
  ["outdoor-chair", "armchair"],
  ["lamp", "floor-lamp"],
]);

export function standInFor(look: ProductLook, size: Size): FurnitureType | null {
  const type = STAND_INS.get(look.category);
  return type && (isLamp({ look }) || stretchOf(type, size) <= MOST_STRETCH) ? type : null;
}

function stretchOf(type: FurnitureType, { width, depth, height }: Size): number {
  const model = FURNITURE[type];
  const scales = [width / model.width, depth / model.depth, height / model.height];
  return Math.max(...scales) / Math.min(...scales);
}
