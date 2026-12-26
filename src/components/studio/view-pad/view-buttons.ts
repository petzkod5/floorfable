import { useSyncExternalStore } from "react";

import { SavedChoice } from "../../quality/saved-choice.ts";

const kept = new SavedChoice("floorfable.view-buttons", ["shown"]);
const listeners = new Set<() => void>();

export function showViewButtons(isShown: boolean): void {
  kept.set(isShown ? "shown" : null);
  for (const listener of listeners) {
    listener();
  }
}

export function useViewButtons(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => kept.get() === "shown",
    () => false,
  );
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
