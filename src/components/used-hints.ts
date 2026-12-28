import { useSyncExternalStore } from "react";

import { Listeners } from "./listeners.ts";
import { SavedChoice } from "./quality/saved-choice.ts";

const DEEDS = ["orbit", "zoom", "look", "walk", "drag", "turn", "take-stairs", "place-piece", "turn-piece"] as const;
const LEVELS = ["done"] as const;
const listeners = new Listeners();
const kept = new Map(DEEDS.map((deed) => [deed, new SavedChoice(`floorfable.hint.${deed}`, LEVELS)]));

export type Deed = (typeof DEEDS)[number];

export function rememberDeed(deed: Deed): void {
  if (isDone(deed)) {
    return;
  }
  kept.get(deed)?.set("done");
  listeners.tell();
}

export function useAreDone(deeds: Deed[]): boolean {
  return useSyncExternalStore(
    listeners.subscribe,
    () => deeds.every((deed) => isDone(deed)),
    () => true,
  );
}

function isDone(deed: Deed): boolean {
  return kept.get(deed)?.get() === "done";
}
