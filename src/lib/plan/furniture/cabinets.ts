import { WALL_HEIGHT } from "../walls.ts";
import type { Size } from "./catalog.ts";

export const CABINET_TYPES = ["base", "drawer-base", "wall", "tall"] as const;
export const HINGES = ["left", "right"] as const;
export const DOOR_STYLES = ["flat", "shaker", "raised"] as const;
export const HANDLE_STYLES = ["bar", "knob", "none"] as const;
export const COUNTERTOP_MATERIALS = ["stone", "wood"] as const;

export type CabinetType = (typeof CABINET_TYPES)[number];
export type Hinge = (typeof HINGES)[number];
export type DoorStyle = (typeof DOOR_STYLES)[number];
export type HandleStyle = (typeof HANDLE_STYLES)[number];
export type Countertop = { material: (typeof COUNTERTOP_MATERIALS)[number]; color: string };
export type CabinetStyle = { door: DoorStyle; color: string; handle: HandleStyle; countertop: Countertop | null };
export type Cabinet = { type: CabinetType; size: Size; bottom: number; hinge: Hinge; style: CabinetStyle };
export type CabinetLook = { hinge?: Hinge | undefined; style?: CabinetStyle | undefined };
type Side = keyof Size;
export type InchesOnSale = Record<Side, readonly number[]>;
type CabinetColor = { name: string; color: string; isWood: boolean };

const WIDEST_WITH_ONE_DOOR = 21;
const USUAL_BOTTOM = 54;
const TOP_OF_SHORT_ONES = 84;
const LOWEST_BOTTOM = 36;
const HIGHEST_BOTTOM = 96;
const SAME_HEIGHT = 0.001;
const TENTHS_OF_MILLIMETERS_PER_INCH = 254;
const TENTHS_OF_MILLIMETERS_PER_METER = 10_000;

export const CABINETS: Record<CabinetType, { name: string; inches: InchesOnSale; usual: Size }> = {
  base: {
    name: "base cabinet",
    inches: { width: everyThree(9, 48), height: [34.5], depth: [24] },
    usual: sizeInInches(24, 34.5, 24),
  },
  "drawer-base": {
    name: "drawer base",
    inches: { width: everyThree(12, 36), height: [34.5], depth: [24] },
    usual: sizeInInches(24, 34.5, 24),
  },
  wall: {
    name: "wall cabinet",
    inches: { width: everyThree(9, 36), height: [12, 18, 30, 36, 42], depth: [12] },
    usual: sizeInInches(24, 30, 12),
  },
  tall: {
    name: "tall cabinet",
    inches: { width: [12, 18, 24, 30, 36], height: [84, 90, 96], depth: [12, 24] },
    usual: sizeInInches(24, 84, 24),
  },
};

export const CABINET_COLORS: CabinetColor[] = [
  { name: "White", color: "#eeece6", isWood: false },
  { name: "Cream", color: "#e2d6bd", isWood: false },
  { name: "Gray", color: "#a3a6a5", isWood: false },
  { name: "Sage", color: "#8d9a80", isWood: false },
  { name: "Navy", color: "#2c3b54", isWood: false },
  { name: "Charcoal", color: "#3b3e41", isWood: false },
  { name: "Oak", color: "#b98d5e", isWood: true },
  { name: "Walnut", color: "#664632", isWood: true },
];

export const FIRST_STYLE: CabinetStyle = { door: "shaker", color: "#eeece6", handle: "bar", countertop: null };
export const FIRST_CABINET: Cabinet = {
  type: "base",
  size: CABINETS.base.usual,
  bottom: 0,
  hinge: "left",
  style: FIRST_STYLE,
};

export function inches(amount: number): number {
  return Math.round(amount * TENTHS_OF_MILLIMETERS_PER_INCH) / TENTHS_OF_MILLIMETERS_PER_METER;
}

export function sizesOf(type: CabinetType): Size[] {
  const { width: widths, height: heights, depth: depths } = CABINETS[type].inches;
  return widths.flatMap((width) =>
    heights.flatMap((height) => depths.map((depth) => sizeInInches(width, height, depth))),
  );
}

export function sizeFor(type: CabinetType, wanted: Size): Size {
  const { width, height, depth } = CABINETS[type].inches;
  return {
    width: nearest(width, wanted.width),
    height: nearest(height, wanted.height),
    depth: nearest(depth, wanted.depth),
  };
}

export function hangs(type: CabinetType): boolean {
  return type === "wall";
}

export function usualBottom(type: CabinetType, { height }: Pick<Size, "height">): number {
  return hangs(type) ? Math.max(inches(USUAL_BOTTOM), toTenths(inches(TOP_OF_SHORT_ONES) - height)) : 0;
}

export function bottomsFor({ height }: Pick<Size, "height">): number[] {
  return everyThree(LOWEST_BOTTOM, HIGHEST_BOTTOM)
    .map((amount) => inches(amount))
    .filter((bottom) => bottom + height <= WALL_HEIGHT);
}

export function refit(before: Cabinet, type: CabinetType, size: Size): Cabinet {
  return { ...before, type, size, bottom: bottomAfter(before, type, size) };
}

function bottomAfter(before: Cabinet, type: CabinetType, size: Size): number {
  const usual = usualBottom(type, size);
  const wasUsual = Math.abs(before.bottom - usualBottom(before.type, before.size)) < SAME_HEIGHT;
  if (wasUsual || !hangs(type)) {
    return usual;
  }
  return before.bottom + size.height <= WALL_HEIGHT ? before.bottom : (bottomsFor(size).at(-1) ?? usual);
}

export function hasOneDoor({ width }: Pick<Size, "width">): boolean {
  return width <= inches(WIDEST_WITH_ONE_DOOR);
}

export function canChooseHinge({ type, size }: Pick<Cabinet, "type" | "size">): boolean {
  return type !== "drawer-base" && hasOneDoor(size);
}

export function isWoodColor(color: string): boolean {
  return CABINET_COLORS.some((one) => one.isWood && one.color === color.toLowerCase());
}

export function describeCabinetsOnSale(): string {
  return CABINET_TYPES.map((type) => {
    const { name, inches: sold } = CABINETS[type];
    return `${type} (${name}): width ${sold.width.join(", ")}, height ${sold.height.join(", ")}, depth ${sold.depth.join(", ")}`;
  }).join("; ");
}

function nearest(sold: readonly number[], meters: number): number {
  const [best = meters] = sold
    .map((amount) => inches(amount))
    .toSorted((one, other) => Math.abs(one - meters) - Math.abs(other - meters));
  return best;
}

function toTenths(meters: number): number {
  return Math.round(meters * TENTHS_OF_MILLIMETERS_PER_METER) / TENTHS_OF_MILLIMETERS_PER_METER;
}

function sizeInInches(width: number, height: number, depth: number): Size {
  return { width: inches(width), depth: inches(depth), height: inches(height) };
}

function everyThree(from: number, to: number): number[] {
  return Array.from({ length: (to - from) / 3 + 1 }, (_, step) => from + step * 3);
}
