import { useSyncExternalStore } from "react";

import { SavedChoice } from "./quality/saved-choice.ts";

export class SavedMark {
  private readonly kept: SavedChoice<string>;
  private readonly word: string;
  private readonly listeners = new Set<() => void>();

  constructor(key: string, word: string) {
    this.kept = new SavedChoice(key, [word]);
    this.word = word;
  }

  readonly isSet = (): boolean => this.kept.get() === this.word;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  set(isSet: boolean): void {
    this.kept.set(isSet ? this.word : null);
    for (const listener of this.listeners) {
      listener();
    }
  }
}

export function useSavedMark({ subscribe, isSet }: SavedMark): boolean {
  return useSyncExternalStore(subscribe, isSet, () => false);
}
