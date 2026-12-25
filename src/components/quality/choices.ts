import { FOCUS_LEVELS, OCCLUSION_LEVELS, QUALITY_LEVELS } from "../../lib/quality.ts";
import { SavedChoice } from "./saved-choice.ts";

const listeners = new Set<() => void>();

export const qualityChoice = new SavedChoice("floorfable.quality", QUALITY_LEVELS);
export const occlusionChoice = new SavedChoice("floorfable.ambient-occlusion", OCCLUSION_LEVELS);
export const focusChoice = new SavedChoice("floorfable.depth-of-field", FOCUS_LEVELS);

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function announce(): void {
  for (const listener of listeners) {
    listener();
  }
}
