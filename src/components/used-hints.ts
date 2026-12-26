import { useSyncExternalStore } from "react";

import { SavedChoice } from "./quality/saved-choice.ts";

const DEEDS = ["orbit", "zoom", "look", "walk", "drag", "turn", "take-stairs", "place-piece", "turn-piece"] as const;
const LEVELS = ["done"] as const;
const listeners = new Set<() => void>();
const kept = new Map(DEEDS.map((deed) => [deed, new SavedChoice(`floorfable.hint.${deed}`, LEVELS)]));

export type Deed = (typeof DEEDS)[number];

export function rememberDeed(deed: Deed): void {
  if (isDone(deed)) {
    return;
  }
  kept.get(deed)?.set("done");
  for (const listener of listeners) {
    listener();
  }
}

export function useAreDone(deeds: Deed[]): boolean {
  return useSyncExternalStore(
    subscribe,
    () => deeds.every((deed) => isDone(deed)),
    () => true,
  );
}

function isDone(deed: Deed): boolean {
  return kept.get(deed)?.get() === "done";
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
