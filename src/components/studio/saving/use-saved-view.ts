import { useEffect, useMemo } from "react";

import type { Units } from "../../../lib/plan/units.ts";
import type { SunControl } from "../use-sun.ts";
import type { Autosave } from "./autosave.ts";
import type { View, Work } from "./work.ts";

type ViewOnShow = { homeId: string; units: Units; daylight: SunControl };

export function useSavedView(autosave: Autosave<Work>, { homeId, units, daylight }: ViewOnShow): void {
  const { shown, sun } = daylight;
  const isShown = shown !== null;
  const view = useMemo<View>(() => ({ units, sun: { on: isShown, settings: sun } }), [units, isShown, sun]);

  useEffect(() => {
    const { home } = autosave.work;
    if (home.id === homeId) {
      autosave.change({ home, view });
    }
  }, [autosave, homeId, view]);
}
