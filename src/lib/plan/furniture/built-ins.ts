import type { ApplianceFinish } from "./appliances.ts";
import { CABINETS, inches } from "./cabinets.ts";
import type { Cabinet } from "./cabinets.ts";
import { countertopOn, withNeededCountertop } from "./countertops.ts";
import { vanityOf } from "./vanities.ts";
import type { Vanity, WantedVanity } from "./vanities.ts";

export const OVEN_CHOICES = ["oven-and-microwave", "double-oven", "single-oven"] as const;
export const COOKTOPS = ["gas", "smooth"] as const;

export type OvenChoice = (typeof OVEN_CHOICES)[number];
export type Cooktop = (typeof COOKTOPS)[number];
export type BuiltIns = { ovens?: OvenChoice; cooktop?: Cooktop; finish?: ApplianceFinish; vanity?: Vanity };
export type WantedBuiltIns = {
  ovens?: OvenChoice | undefined;
  cooktop?: Cooktop | null | undefined;
  finish?: ApplianceFinish | undefined;
  vanity?: WantedVanity | undefined;
};
type OvenPart = keyof typeof PART_HEIGHTS;
export type OvenRow = { part: OvenPart; from: number; to: number };
type Unfitted = Omit<Cabinet, keyof BuiltIns>;

export const OVEN_WIDTH = inches(28.5);

const PART_HEIGHTS = { oven: inches(24), controls: inches(4), microwave: inches(15) };
const OVENS: Record<OvenChoice, { bottom: number; parts: OvenPart[] }> = {
  "oven-and-microwave": { bottom: inches(22.5), parts: ["oven", "controls", "microwave"] },
  "double-oven": { bottom: inches(16.5), parts: ["oven", "oven", "controls"] },
  "single-oven": { bottom: inches(31), parts: ["oven", "controls"] },
};
const COOKTOP_WIDTHS = [inches(30), inches(36)];
const SAME_WIDTH = 0.001;

export const FIRST_OVEN_SIZE = CABINETS.oven.usual;
export const FIRST_COOKTOP_SIZE = { ...CABINETS.base.usual, width: inches(30) };

export function ovenRows(ovens: OvenChoice): OvenRow[] {
  const { bottom, parts } = OVENS[ovens];
  let from = bottom;
  return parts.map((part) => {
    const row = { part, from, to: from + PART_HEIGHTS[part] };
    from = row.to;
    return row;
  });
}

export function canHaveCooktop(cabinet: Pick<Cabinet, "type" | "size" | "style">): boolean {
  const { type, size } = cabinet;
  const isWideEnough = COOKTOP_WIDTHS.some((width) => Math.abs(width - size.width) < SAME_WIDTH);
  return type === "base" && isWideEnough && countertopOn(cabinet) !== null;
}

export function builtInsOf(cabinet: Pick<Cabinet, "type" | "size" | "style"> & WantedBuiltIns): BuiltIns {
  const { type, ovens = "oven-and-microwave", cooktop, finish = "stainless", vanity } = cabinet;
  if (type === "vanity") {
    return { vanity: vanityOf(vanity) };
  }
  if (type === "oven") {
    return { ovens, finish };
  }
  return cooktop && canHaveCooktop(cabinet) ? { cooktop, finish } : {};
}

export function fitBuiltIns({ ovens, cooktop, finish, vanity, ...cabinet }: Unfitted & WantedBuiltIns): Cabinet {
  const fitted = { ...cabinet, style: withNeededCountertop(cabinet.type, cabinet.style) };
  return { ...fitted, ...builtInsOf({ ...fitted, ovens, cooktop, finish, vanity }) };
}
