import { inches } from "./cabinets.ts";
import type { Cabinet, CabinetType, Countertop } from "./cabinets.ts";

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

const TYPES_WITH_COUNTERTOP = new Set<CabinetType>(["base", "drawer-base", "corner-base"]);

export function canHaveCountertop(type: CabinetType): boolean {
  return TYPES_WITH_COUNTERTOP.has(type);
}

export function countertopOn({ type, style }: Pick<Cabinet, "type" | "style">): Countertop | null {
  return canHaveCountertop(type) ? style.countertop : null;
}

export function heightWithCountertop(cabinet: Pick<Cabinet, "type" | "size" | "style">): number {
  const { height } = cabinet.size;
  return countertopOn(cabinet) ? height + COUNTERTOP.thickness : height;
}

export function isMadeOf(countertop: Countertop | null, { material, color }: Slab): boolean {
  return countertop?.material === material && countertop.color.toLowerCase() === color.toLowerCase();
}

export function describeCountertops(): string {
  return COUNTERTOPS.map(({ name, material, color }) => `${name} (${material}, ${color})`).join(", ");
}
