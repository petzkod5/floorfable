import { WALL_HEIGHT } from "../walls.ts";
import type { Backsplash } from "./backsplashes.ts";
import { bottomsFor, inches, inMeters, nearest, sizeInInches } from "./cabinets.ts";
import type { Countertop, Hinge } from "./cabinets.ts";
import type { Size } from "./catalog.ts";

export const APPLIANCE_TYPES = [
  "top-freezer-fridge",
  "bottom-freezer-fridge",
  "side-by-side-fridge",
  "french-door-fridge",
  "slide-in-range",
  "freestanding-range",
  "dishwasher",
  "hanging-microwave",
  "compact-hanging-microwave",
  "under-cabinet-hood",
  "chimney-hood",
] as const;
export const APPLIANCE_FINISHES = ["stainless", "black-stainless", "white", "black"] as const;
export const RANGE_TOPS = ["gas", "smooth", "coil"] as const;

export type ApplianceType = (typeof APPLIANCE_TYPES)[number];
export type ApplianceFinish = (typeof APPLIANCE_FINISHES)[number];
export type RangeTop = (typeof RANGE_TOPS)[number];
export type Appliance = {
  type: ApplianceType;
  size: Size;
  bottom: number;
  finish: ApplianceFinish;
  top?: RangeTop;
  hinge?: Hinge;
  countertop?: Countertop | null;
};
export type ApplianceSizing = Partial<Pick<Appliance, "size" | "bottom">>;
export type ApplianceLook = {
  finish?: ApplianceFinish | undefined;
  top?: RangeTop | undefined;
  hinge?: Hinge | undefined;
  countertop?: Countertop | null | undefined;
  backsplash?: Backsplash | null | undefined;
};
type InchesOnSale = Record<keyof Size, readonly number[]>;
type Hanging = { bottom: number; goesUpTo: "cabinet" | "ceiling" };
type Sold = { name: string; inches: InchesOnSale; chooses: "top" | "hinge" | "countertop" | null; hangs?: Hanging };
type Purpose = keyof typeof USUAL_WIDTH;

const LEFT_DOOR_SHARE = 0.42;
const USUAL_WIDTH = { fridge: inches(36), range: inches(30), dishwasher: inches(24), "above a range": inches(30) };
const PURPOSES = { hinge: "fridge", top: "range", countertop: "dishwasher" } as const;

export const APPLIANCES: Record<ApplianceType, Sold> = {
  "top-freezer-fridge": {
    name: "top-freezer fridge",
    inches: { width: [28, 30, 33], height: [66], depth: [30] },
    chooses: "hinge",
  },
  "bottom-freezer-fridge": {
    name: "bottom-freezer fridge",
    inches: { width: [30, 33], height: [68], depth: [33] },
    chooses: "hinge",
  },
  "side-by-side-fridge": {
    name: "side-by-side fridge",
    inches: { width: [33, 36], height: [70], depth: [30] },
    chooses: null,
  },
  "french-door-fridge": {
    name: "French-door fridge",
    inches: { width: [30, 33, 36], height: [70], depth: [29, 34] },
    chooses: null,
  },
  "slide-in-range": {
    name: "slide-in range",
    inches: { width: [24, 30, 36, 48], height: [36], depth: [28] },
    chooses: "top",
  },
  "freestanding-range": {
    name: "freestanding range",
    inches: { width: [24, 30, 36], height: [47], depth: [28] },
    chooses: "top",
  },
  dishwasher: {
    name: "dishwasher",
    inches: { width: [18, 24], height: [34.5], depth: [24] },
    chooses: "countertop",
  },
  "hanging-microwave": {
    name: "hanging microwave",
    inches: { width: [30], height: [17], depth: [16] },
    chooses: null,
    hangs: { bottom: 49, goesUpTo: "cabinet" },
  },
  "compact-hanging-microwave": {
    name: "compact hanging microwave",
    inches: { width: [24], height: [10], depth: [13] },
    chooses: null,
    hangs: { bottom: 44, goesUpTo: "cabinet" },
  },
  "under-cabinet-hood": {
    name: "under-cabinet hood",
    inches: { width: [30, 36], height: [6], depth: [20] },
    chooses: null,
    hangs: { bottom: 60, goesUpTo: "cabinet" },
  },
  "chimney-hood": {
    name: "chimney hood",
    inches: { width: [30, 36, 48], height: [36], depth: [20] },
    chooses: null,
    hangs: { bottom: 60, goesUpTo: "ceiling" },
  },
};

export const FINISH_LOOKS: Record<ApplianceFinish, { name: string; color: string }> = {
  stainless: { name: "Stainless steel", color: "#b7b9bb" },
  "black-stainless": { name: "Black stainless", color: "#56575b" },
  white: { name: "White", color: "#f0f0ed" },
  black: { name: "Black", color: "#1f1f21" },
};

export const FIRST_APPLIANCE: Appliance = {
  type: "french-door-fridge",
  size: sizeInInches(36, 70, 34),
  bottom: 0,
  finish: "stainless",
};

export function appliancesOnSale(type: ApplianceType): Size[] {
  const { width: widths, height: heights, depth: depths } = lengthsOnSale(type);
  return widths.flatMap((width) =>
    heights.flatMap((height) => depths.map((depth): Size => ({ width, height, depth }))),
  );
}

export function lengthsOnSale(type: ApplianceType): Record<keyof Size, number[]> {
  const { width, height, depth } = APPLIANCES[type].inches;
  return { width: inMeters(width), height: inMeters(height), depth: inMeters(depth) };
}

export function changeType(
  { type: before, size, top, hinge, countertop, ...kept }: Appliance,
  type: ApplianceType,
): Appliance {
  const sold = lengthsOnSale(type);
  const width = purposeOf(before) === purposeOf(type) ? size.width : USUAL_WIDTH[purposeOf(type)];
  return {
    ...kept,
    type,
    bottom: usualBottomOf(type),
    size: {
      width: nearest(sold.width, width),
      height: nearest(sold.height, size.height),
      depth: nearest(sold.depth, size.depth),
    },
    ...optionsOf(type, { top, hinge, countertop }),
  };
}

function purposeOf(type: ApplianceType): Purpose {
  if (hangsOnWall(type)) {
    return "above a range";
  }
  const { chooses } = APPLIANCES[type];
  return chooses === null ? "fridge" : PURPOSES[chooses];
}

export function hangsOnWall(type: ApplianceType): boolean {
  return APPLIANCES[type].hangs !== undefined;
}

export function fitsUnderCabinets(type: ApplianceType): boolean {
  return APPLIANCES[type].hangs?.goesUpTo === "cabinet";
}

export function reachesCeiling(type: ApplianceType): boolean {
  return APPLIANCES[type].hangs?.goesUpTo === "ceiling";
}

export function heightWhenHung({ type, size, bottom }: Pick<Appliance, "type" | "size" | "bottom">): number {
  return reachesCeiling(type) ? Math.max(size.height, WALL_HEIGHT - bottom) : size.height;
}

export function usualBottomOf(type: ApplianceType): number {
  return inches(APPLIANCES[type].hangs?.bottom ?? 0);
}

export function heightsToHang({ type, size }: Pick<Appliance, "type" | "size">): number[] {
  return [...new Set([usualBottomOf(type), ...bottomsFor(size)])].toSorted((one, other) => one - other);
}

export function optionsOf(
  type: ApplianceType,
  { top = "gas", hinge = "left", countertop }: Omit<ApplianceLook, "finish" | "backsplash">,
): Pick<Appliance, "top" | "hinge" | "countertop"> {
  const { chooses } = APPLIANCES[type];
  if (chooses === "top") {
    return { top };
  }
  if (chooses === "countertop") {
    return countertop === undefined ? {} : { countertop };
  }
  return chooses === "hinge" ? { hinge } : {};
}

export function doorSeam(type: ApplianceType, width: number): number | null {
  if (type === "side-by-side-fridge") {
    return (LEFT_DOOR_SHARE - 0.5) * width;
  }
  return type === "french-door-fridge" ? 0 : null;
}

export function describeAppliancesOnSale(): string {
  return APPLIANCE_TYPES.map((type) => {
    const { name, inches: sold, hangs } = APPLIANCES[type];
    const sizes = `width ${sold.width.join(", ")}, height ${sold.height.join(", ")}, depth ${sold.depth.join(", ")}`;
    const hung = hangs ? `, usually hung ${hangs.bottom} above the floor` : "";
    const chimney = reachesCeiling(type) ? ", with a chimney that is drawn on up to the ceiling" : "";
    return `${type} (${name}): ${sizes}${hung}${chimney}`;
  }).join("; ");
}
