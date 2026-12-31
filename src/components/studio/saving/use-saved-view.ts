import { useEffect } from "react";

import type { Units } from "../../../lib/plan/units.ts";
import type { SunControl } from "../use-sun.ts";
import type { Autosave } from "./autosave.ts";
import type { Work } from "./work.ts";

type ViewOnShow = { homeId: string; units: Units; daylight: SunControl };

export function useSavedView(autosave: Autosave<Work>, { homeId, units, daylight }: ViewOnShow): void {
  const { shown, sun } = daylight;
  const isShown = shown !== null;

  useEffect(() => {
    const { home } = autosave.work;
    if (home.id === homeId) {
      autosave.change({ home, view: { units, sun: { on: isShown, settings: sun } } });
    }
  }, [autosave, homeId, units, isShown, sun]);
}
