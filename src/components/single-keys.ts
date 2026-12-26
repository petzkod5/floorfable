import { SavedMark, useSavedMark } from "./saved-mark.ts";

const switchedOff = new SavedMark("floorfable.single-keys", "off");

export function allowSingleKeys(isAllowed: boolean): void {
  switchedOff.set(!isAllowed);
}

export function useSingleKeys(): boolean {
  return !useSavedMark(switchedOff);
}
