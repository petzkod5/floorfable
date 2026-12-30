import { FINISH_LOOKS } from "../../../lib/plan/furniture/appliances.ts";
import type { ApplianceFinish } from "../../../lib/plan/furniture/appliances.ts";
import type { ShownAppliance } from "../../../lib/plan/furniture/catalog.ts";
import type { Layer } from "../products/product-model.ts";

type Surface = Pick<Layer, "color" | "finish">;
type Surfaces = Record<"front" | "side" | "handle", Surface>;
export type ApplianceToBuild = Pick<ShownAppliance, "appliance" | "width" | "height" | "depth" | "finish"> &
  Pick<ShownAppliance, "top" | "hinge" | "countertop" | "coveredSides">;
export type ApplianceLayers = { body: Layer[]; grips: Layer[] };

export const GAP = 0.004;
export const REVEAL = 0.004;
export const SHADOW: Surface = { color: "#141415", finish: "painted" };
export const GLASS: Surface = { color: "#121214", finish: "glass" };
export const DISPLAY_GLOW: Surface = { color: "#7fb4c4", finish: "painted" };
export const CAST_IRON: Surface = { color: "#262628", finish: "painted" };

const SURFACES: Record<ApplianceFinish, Surfaces> = {
  stainless: {
    front: { color: FINISH_LOOKS.stainless.color, finish: "metal" },
    side: { color: "#8d8f91", finish: "painted" },
    handle: { color: "#c9cbcd", finish: "metal" },
  },
  "black-stainless": {
    front: { color: FINISH_LOOKS["black-stainless"].color, finish: "metal" },
    side: { color: "#363739", finish: "painted" },
    handle: { color: "#6b6c70", finish: "metal" },
  },
  white: inOneColor(FINISH_LOOKS.white.color),
  black: inOneColor(FINISH_LOOKS.black.color),
};

export function surfacesOf(finish: ApplianceFinish): Surfaces {
  return SURFACES[finish];
}

function inOneColor(color: string): Surfaces {
  const surface: Surface = { color, finish: "painted" };
  return { front: surface, side: surface, handle: surface };
}
