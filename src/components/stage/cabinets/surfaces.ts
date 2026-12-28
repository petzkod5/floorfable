import { isWoodColor } from "../../../lib/plan/furniture/cabinets.ts";
import type { Cabinet as PlacedCabinet } from "../../../lib/plan/furniture/cabinets.ts";
import type { CountertopSide } from "../../../lib/plan/furniture/catalog.ts";
import { shade } from "../products/general-colors.ts";
import type { Layer } from "../products/product-model.ts";

export type Cabinet = Omit<PlacedCabinet, "bottom"> & { coveredSides: CountertopSide[] };

export const REVEAL = { depth: 0.004, inset: 0.002 };
export const SHADOW = "#1c1a18";
export const STEEL = "#a9abad";
const TOE_KICK_SHADE = 0.35;

export function surface(color: string): Pick<Layer, "color" | "finish" | "grain"> {
  return { color, finish: isWoodColor(color) ? "wood" : "painted", grain: "y" };
}

export function toeKickSurface(color: string): Pick<Layer, "color" | "finish" | "grain"> {
  return surface(shade(color, TOE_KICK_SHADE));
}
