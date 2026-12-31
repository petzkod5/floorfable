import type { Units } from "../../lib/plan/units.ts";
import type { Autosave } from "./saving/autosave.ts";
import { useSavedView } from "./saving/use-saved-view.ts";
import type { View, Work } from "./saving/work.ts";
import { useSun } from "./use-sun.ts";
import type { SunControl } from "./use-sun.ts";
import { useUnits } from "./use-units.ts";

export type ViewChoices = {
  units: Units;
  changeUnits: (units: Units) => void;
  daylight: SunControl;
  restoreView: (homeId: string, view: View) => void;
};

export function useViewChoices(autosave: Autosave<Work>, homeId: string): ViewChoices {
  const daylight = useSun();
  const { units, change, restore } = useUnits(homeId);
  useSavedView(autosave, { homeId, units, daylight });

  return {
    units,
    changeUnits: change,
    daylight,
    restoreView: (restoredId, view) => {
      restore(restoredId, view.units);
      daylight.restore(view.sun);
    },
  };
}
