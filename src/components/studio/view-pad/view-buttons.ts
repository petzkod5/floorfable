import { SavedMark, useSavedMark } from "../../saved-mark.ts";

const shown = new SavedMark("floorfable.view-buttons", "shown");

export function showViewButtons(isShown: boolean): void {
  shown.set(isShown);
}

export function useViewButtons(): boolean {
  return useSavedMark(shown);
}
