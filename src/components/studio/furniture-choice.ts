import { useSyncExternalStore } from "react";

import { SavedChoice } from "../quality/saved-choice.ts";

const hiding = new SavedChoice("floorfable.furniture", ["hidden"]);
const listeners = new Set<() => void>();

export function useIsFurnished(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => hiding.get() === null,
    () => true,
  );
}

export function changeFurnished(isFurnished: boolean): void {
  hiding.set(isFurnished ? null : "hidden");
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
