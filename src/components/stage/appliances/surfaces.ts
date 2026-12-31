import { FINISH_LOOKS } from "../../../lib/plan/furniture/appliances.ts";
import type { ApplianceFinish } from "../../../lib/plan/furniture/appliances.ts";
import type { ShownAppliance } from "../../../lib/plan/furniture/catalog.ts";
import type { Layer } from "../products/product-model.ts";

type Surface = Pick<Layer, "color" | "finish">;
type Surfaces = Record<"front" | "side" | "handle" | "pointer", Surface>;
export type ApplianceToBuild = Pick<ShownAppliance, "appliance" | "width" | "height" | "depth" | "finish"> &
  Pick<ShownAppliance, "top" | "hinge" | "countertop" | "coveredSides">;
export type ApplianceLayers = { body: Layer[]; grips: Layer[] };

export const GAP = 0.004;
export const REVEAL = 0.008;
export const SHADOW: Surface = { color: "#141415", finish: "painted" };
export const GLASS: Surface = { color: "#121214", finish: "glass" };
export const WINDOW: Surface = { color: "#050506", finish: "glass" };
export const RACK: Surface = { color: "#4a4b4e", finish: "painted" };
export const DISPLAY_GLOW: Surface = { color: "#a8dbe8", finish: "painted" };
export const PRINT: Surface = { color: "#8b8d91", finish: "painted" };
export const CAST_IRON: Surface = { color: "#262628", finish: "painted" };
export const BLACK_ENAMEL: Surface = { color: "#161618", finish: "ceramic" };
export const TRIM: Surface = { color: "#2b2c2e", finish: "painted" };

const WHITE_MARK: Surface = { color: "#eeeeec", finish: "painted" };
const SURFACES: Record<ApplianceFinish, Surfaces> = {
  stainless: {
    front: { color: FINISH_LOOKS.stainless.color, finish: "metal" },
    side: { color: "#8d8f91", finish: "painted" },
    handle: { color: "#c9cbcd", finish: "metal" },
    pointer: SHADOW,
  },
  "black-stainless": {
    front: { color: FINISH_LOOKS["black-stainless"].color, finish: "metal" },
    side: { color: "#363739", finish: "painted" },
    handle: { color: "#6b6c70", finish: "metal" },
    pointer: WHITE_MARK,
  },
  white: inEnamel(FINISH_LOOKS.white.color, SHADOW),
  black: inEnamel(FINISH_LOOKS.black.color, WHITE_MARK),
};

export function surfacesOf(finish: ApplianceFinish): Surfaces {
  return SURFACES[finish];
}

function inEnamel(color: string, pointer: Surface): Surfaces {
  const enamel: Surface = { color, finish: "ceramic" };
  return { front: enamel, side: { color, finish: "painted" }, handle: enamel, pointer };
}
