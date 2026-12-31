import { inches, inMeters, nearest } from "./cabinets.ts";
import type { Size } from "./catalog.ts";

export const TUB_ENTRANCES = ["tub", "tub-screen", "tub-sliding"] as const;

export type TubEntrance = (typeof TUB_ENTRANCES)[number];

const INCHES = { width: [60, 66, 72], height: [78], depth: [30, 32] };

export const TUB_HEIGHT = inches(20);

export const TUB_GLASS_NAMES: Record<TubEntrance, string> = {
  tub: "None",
  "tub-screen": "Screen",
  "tub-sliding": "Sliding",
};

export const TUB_LENGTHS: Record<keyof Size, number[]> = {
  width: inMeters(INCHES.width),
  height: inMeters(INCHES.height),
  depth: inMeters(INCHES.depth),
};

export function isTubEntrance(entrance: string): entrance is TubEntrance {
  return TUB_ENTRANCES.some((one) => one === entrance);
}

export function sizeOnSale(sold: Record<keyof Size, number[]>, { width, height, depth }: Size): Size {
  return {
    width: nearest(sold.width, width),
    height: nearest(sold.height, height),
    depth: nearest(sold.depth, depth),
  };
}

export function describeTubsOnSale(): string {
  const { width, height, depth } = INCHES;
  return `width ${width.join(", ")}, height ${height.join(", ")}, depth ${depth.join(", ")}`;
}
