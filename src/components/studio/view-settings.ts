import type { Units } from "../../lib/plan/units.ts";
import type { Furnishing } from "./use-furnishing.ts";
import type { SunControl } from "./use-sun.ts";

export type ViewSettings = {
  units: Units;
  changeUnits: (units: Units) => void;
  furnishing: Furnishing;
  daylight: SunControl;
  hasSingleKeys: boolean;
};
