import { SavedMark, useSavedMark } from "../saved-mark.ts";

const hidden = new SavedMark("floorfable.furniture", "hidden");

export function useIsFurnished(): boolean {
  return !useSavedMark(hidden);
}

export function changeFurnished(isFurnished: boolean): void {
  hidden.set(!isFurnished);
}
