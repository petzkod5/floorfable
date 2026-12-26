import { useCallback, useState } from "react";

import { guessPlace } from "../../lib/places.ts";
import type { Place, SunSettings } from "../../lib/sun.ts";
import type { ChangeSun } from "../sun/use-day-player.ts";
import { changeSun, chooseCity, restoreSun, switchSun } from "./sun-state.ts";
import type { SavedSun, SunState } from "./sun-state.ts";

export type SunControl = SunState & {
  shown: SunSettings | null;
  toggle: () => void;
  choosePlace: (place: Place) => void;
  change: ChangeSun;
  restore: (saved: SavedSun) => void;
};

const EVEN_LIGHT: SunState = { isOn: false, sun: null, asksForCity: false, timesRestored: 0 };

export function useSun(): SunControl {
  const [state, setState] = useState<SunState>(EVEN_LIGHT);
  const { timesRestored } = state;

  const change = useCallback<ChangeSun>(
    (apply) => setState((now) => changeSun(now, { timesRestored, apply })),
    [timesRestored],
  );

  function toggle(): void {
    setState((now) => switchSun(now, () => guessPlace(new Intl.DateTimeFormat().resolvedOptions().timeZone)));
  }

  function choosePlace(place: Place): void {
    setState((now) => chooseCity(now, place));
  }

  function restore(saved: SavedSun): void {
    setState((now) => restoreSun(now, saved));
  }

  return { ...state, shown: state.isOn ? state.sun : null, toggle, choosePlace, change, restore };
}
