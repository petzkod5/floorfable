import type { Spot } from "../geometry.ts";
import { WALL_HEIGHT } from "../walls.ts";
import type { Backsplash } from "./backsplashes.ts";
import type { BuiltIns, WantedBuiltIns } from "./built-ins.ts";
import type { Size } from "./catalog.ts";

export const KITCHEN_CABINET_TYPES = [
  "base",
  "drawer-base",
  "corner-base",
  "wall",
  "corner-wall",
  "tall",
  "oven",
] as const;
export const CABINET_TYPES = [...KITCHEN_CABINET_TYPES, "vanity", "medicine"] as const;
export const HINGES = ["left", "right"] as const;
export const DOOR_STYLES = ["flat", "shaker", "raised"] as const;
export const HANDLE_STYLES = ["bar", "knob", "none"] as const;
export const COUNTERTOP_MATERIALS = ["stone", "wood"] as const;
export const COUNTERTOP_EDGES = ["square", "rounded", "chamfered"] as const;

export type CabinetType = (typeof CABINET_TYPES)[number];
export type Hinge = (typeof HINGES)[number];
export type DoorStyle = (typeof DOOR_STYLES)[number];
export type HandleStyle = (typeof HANDLE_STYLES)[number];
export type CountertopEdge = (typeof COUNTERTOP_EDGES)[number];
export type Countertop = {
  material: (typeof COUNTERTOP_MATERIALS)[number];
  color: string;
  edge: CountertopEdge;
  backsplash?: Backsplash;
};
export type CabinetStyle = { door: DoorStyle; color: string; handle: HandleStyle; countertop: Countertop | null };
export type Cabinet = { type: CabinetType; size: Size; bottom: number; hinge: Hinge; style: CabinetStyle } & BuiltIns;
export type CabinetLook = WantedBuiltIns & {
  hinge?: Hinge | undefined;
  style?: Partial<CabinetStyle> | undefined;
  backsplash?: Backsplash | null | undefined;
};
type InchesOnSale = {
  width: readonly number[];
  height: readonly number[];
  depth: readonly number[] | "same-as-width";
};
type CabinetColor = { name: string; color: string; isWood: boolean };

const WIDEST_WITH_ONE_DOOR = 21;
const WIDEST_WITH_ONE_MIRROR = 24;
const ABOVE_TAPS = 48;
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
  "corner-base": {
    name: "corner base",
    inches: { width: [33, 36], height: [34.5], depth: "same-as-width" },
    usual: sizeInInches(36, 34.5, 36),
  },
  wall: {
    name: "wall cabinet",
    inches: { width: everyThree(9, 36), height: [12, 18, 30, 36, 42], depth: [12] },
    usual: sizeInInches(24, 30, 12),
  },
  "corner-wall": {
    name: "corner wall cabinet",
    inches: { width: [24], height: [30, 36, 42], depth: "same-as-width" },
    usual: sizeInInches(24, 30, 24),
  },
  tall: {
    name: "tall cabinet",
    inches: { width: [12, 18, 24, 30, 36], height: [84, 90, 96], depth: [12, 24] },
    usual: sizeInInches(24, 84, 24),
  },
  oven: {
    name: "oven cabinet",
    inches: { width: [30, 33], height: [84, 90, 96], depth: [24] },
    usual: sizeInInches(30, 84, 24),
  },
  vanity: {
    name: "vanity",
    inches: { width: [24, 30, 36, 48, 60, 72], height: [31.5, 34.5], depth: [21] },
    usual: sizeInInches(36, 34.5, 21),
  },
  medicine: {
    name: "medicine cabinet",
    inches: { width: [15, 24, 30, 36], height: [26, 30], depth: [5] },
    usual: sizeInInches(24, 30, 5),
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

export const FIRST_STYLE: CabinetStyle = {
  door: "shaker",
  color: "#eeece6",
  handle: "bar",
  countertop: { material: "stone", color: "#e9e6df", edge: "square" },
};
export const FIRST_CABINET: Cabinet = {
  type: "base",
  size: CABINETS.base.usual,
  bottom: 0,
  hinge: "left",
  style: FIRST_STYLE,
};

export const FIRST_VANITY_CABINET: Cabinet = { ...FIRST_CABINET, type: "vanity", size: CABINETS.vanity.usual };

export function inches(amount: number): number {
  return Math.round(amount * TENTHS_OF_MILLIMETERS_PER_INCH) / TENTHS_OF_MILLIMETERS_PER_METER;
}

export function sizesOf(type: CabinetType): Size[] {
  const { width: widths, height: heights } = CABINETS[type].inches;
  return inMeters(widths).flatMap((width) =>
    inMeters(heights).flatMap((height) => depthsFor(type, width).map((depth) => ({ width, depth, height }))),
  );
}

export function soldBeside(type: CabinetType, { width }: Size): Record<keyof Size, number[]> {
  const sold = CABINETS[type].inches;
  return { width: inMeters(sold.width), height: inMeters(sold.height), depth: depthsFor(type, width) };
}

export function resize(type: CabinetType, size: Size, changed: Partial<Size>): Size {
  const next = { ...size, ...changed };
  return isCorner(type) ? { ...next, depth: next.width } : next;
}

export function sizeFor(type: CabinetType, wanted: Size): Size {
  const sold = CABINETS[type].inches;
  const width = nearest(inMeters(sold.width), wanted.width);
  return {
    width,
    height: nearest(inMeters(sold.height), wanted.height),
    depth: nearest(depthsFor(type, width), wanted.depth),
  };
}

export function isCorner(type: CabinetType): boolean {
  return type === "corner-base" || type === "corner-wall";
}

export function depthOfNeighbors(type: CabinetType): number {
  return CABINETS[hangs(type) ? "wall" : "base"].usual.depth;
}

export function cornerFront(type: CabinetType, width: number): Spot[] {
  const end = width / 2;
  const face = depthOfNeighbors(type) - end;
  const [right, inner, left] = [
    { x: end, z: face },
    { x: face, z: face },
    { x: face, z: end },
  ];
  return hangs(type) ? [right, left] : [right, inner, left];
}

export function hangs(type: CabinetType): boolean {
  return type === "medicine" || leavesRoomBelow(type);
}

export function leavesRoomBelow(type: CabinetType): boolean {
  return type === "wall" || type === "corner-wall";
}

export function usualBottom(type: CabinetType, { height }: Pick<Size, "height">): number {
  if (type === "medicine") {
    return inches(ABOVE_TAPS);
  }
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

export function hasOneMirror({ width }: Pick<Size, "width">): boolean {
  return width <= inches(WIDEST_WITH_ONE_MIRROR);
}

export function canChooseHinge({ type, size }: Pick<Cabinet, "type" | "size">): boolean {
  if (type === "medicine") {
    return hasOneMirror(size);
  }
  return isCorner(type) || (type !== "drawer-base" && hasOneDoor(size));
}

export function isWoodColor(color: string): boolean {
  return CABINET_COLORS.some((one) => one.isWood && one.color === color.toLowerCase());
}

export function describeCabinetsOnSale(): string {
  return CABINET_TYPES.map((type) => {
    const { name, inches: sold } = CABINETS[type];
    return `${type} (${name}): width ${sold.width.join(", ")}, height ${sold.height.join(", ")}, depth ${describeDepth(sold.depth)}`;
  }).join("; ");
}

function describeDepth(depth: InchesOnSale["depth"]): string {
  return depth === "same-as-width" ? "the same as the width" : depth.join(", ");
}

export function inMeters(sold: readonly number[]): number[] {
  return sold.map((amount) => inches(amount));
}

function depthsFor(type: CabinetType, width: number): number[] {
  const { depth } = CABINETS[type].inches;
  return depth === "same-as-width" ? [width] : inMeters(depth);
}

export function nearest(sold: number[], meters: number): number {
  const [best = meters] = sold.toSorted((one, other) => Math.abs(one - meters) - Math.abs(other - meters));
  return best;
}

export function toTenths(meters: number): number {
  return Math.round(meters * TENTHS_OF_MILLIMETERS_PER_METER) / TENTHS_OF_MILLIMETERS_PER_METER;
}

export function sizeInInches(width: number, height: number, depth: number): Size {
  return { width: inches(width), depth: inches(depth), height: inches(height) };
}

function everyThree(from: number, to: number): number[] {
  return Array.from({ length: (to - from) / 3 + 1 }, (_, step) => from + step * 3);
}
