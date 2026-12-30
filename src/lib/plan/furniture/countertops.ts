import { APPLIANCES } from "./appliances.ts";
import type { Appliance, ApplianceType } from "./appliances.ts";
import { FIRST_STYLE, inches } from "./cabinets.ts";
import type { Cabinet, CabinetStyle, CabinetType, Countertop } from "./cabinets.ts";
import type { ShownPiece } from "./catalog.ts";

type Slab = Omit<Countertop, "edge">;

export const COUNTERTOP = {
  thickness: inches(1.5),
  overhang: inches(1.5),
  rounding: inches(0.5),
  chamfer: inches(0.375),
};

export const COUNTERTOPS: ({ name: string } & Slab)[] = [
  { name: "White stone", material: "stone", color: "#e9e6df" },
  { name: "Sand stone", material: "stone", color: "#cdbfa8" },
  { name: "Gray stone", material: "stone", color: "#9b9c9a" },
  { name: "Black stone", material: "stone", color: "#2d2d2f" },
  { name: "Oak wood", material: "wood", color: "#b98d5e" },
  { name: "Walnut wood", material: "wood", color: "#664632" },
];

const TYPES_WITH_COUNTERTOP = new Set<CabinetType>(["base", "drawer-base", "corner-base", "vanity"]);

export function canHaveCountertop(type: CabinetType): boolean {
  return TYPES_WITH_COUNTERTOP.has(type);
}

export function countertopOn({ type, style }: Pick<Cabinet, "type" | "style">): Countertop | null {
  return canHaveCountertop(type) ? withNeededCountertop(type, style).countertop : null;
}

export function needsCountertop(type: CabinetType): boolean {
  return type === "vanity";
}

export function withNeededCountertop(
  type: CabinetType,
  style: CabinetStyle,
  instead: Countertop | null = null,
): CabinetStyle {
  return needsCountertop(type) && style.countertop === null
    ? { ...style, countertop: instead ?? FIRST_STYLE.countertop }
    : style;
}

export function goesUnderCountertop(type: ApplianceType): boolean {
  return APPLIANCES[type].chooses === "countertop";
}

export function countertopOver({
  type,
  countertop = FIRST_STYLE.countertop,
}: Pick<Appliance, "type" | "countertop">): Countertop | null {
  return goesUnderCountertop(type) ? countertop : null;
}

export function countertopOf(piece: ShownPiece): Countertop | null {
  if (piece.type === "cabinet") {
    return countertopOn({ type: piece.cabinet, style: piece.style });
  }
  return piece.type === "appliance" ? piece.countertop : null;
}

export function heightWith(countertop: Countertop | null, height: number): number {
  return countertop ? height + COUNTERTOP.thickness : height;
}

export function heightWithout(countertop: Countertop | null, height: number): number {
  return countertop ? height - COUNTERTOP.thickness : height;
}

export function isMadeOf(countertop: Countertop | null, { material, color }: Slab): boolean {
  return countertop?.material === material && countertop.color.toLowerCase() === color.toLowerCase();
}

export function describeCountertops(): string {
  return COUNTERTOPS.map(({ name, material, color }) => `${name} (${material}, ${color})`).join(", ");
}
