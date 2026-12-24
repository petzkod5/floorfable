import type { Units } from "../../lib/plan/units.ts";
import type { SunControl } from "./use-sun.ts";

export type ViewSettings = {
  units: Units;
  changeUnits: (units: Units) => void;
  isFurnished: boolean;
  changeFurnished: (isFurnished: boolean) => void;
  daylight: SunControl;
};
