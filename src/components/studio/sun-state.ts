import type { FableSettings } from "../../lib/fable.ts";
import { defaultSun } from "../../lib/sun.ts";
import type { Place, SunSettings } from "../../lib/sun.ts";

export type SavedSun = FableSettings["sun"];
export type SunState = { isOn: boolean; sun: SunSettings | null; asksForCity: boolean; timesRestored: number };
type SunChange = { timesRestored: number; apply: (sun: SunSettings) => SunSettings };

export function changeSun(state: SunState, { timesRestored, apply }: SunChange): SunState {
  const isOutdated = timesRestored !== state.timesRestored;
  return isOutdated || !state.sun ? state : { ...state, sun: apply(state.sun) };
}

export function switchSun(state: SunState, guess: () => Place | null): SunState {
  if (state.isOn || state.sun) {
    return { ...state, isOn: !state.isOn };
  }
  const place = guess();
  return { ...state, isOn: true, sun: place && defaultSun(place), asksForCity: place === null };
}

export function chooseCity(state: SunState, place: Place): SunState {
  return { ...state, sun: state.sun ? { ...state.sun, place } : defaultSun(place) };
}

export function restoreSun(state: SunState, { on, settings }: SavedSun): SunState {
  return { isOn: on && settings !== null, sun: settings, asksForCity: false, timesRestored: state.timesRestored + 1 };
}
