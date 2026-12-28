import { useSyncExternalStore } from "react";

import { Listeners } from "./listeners.ts";
import { SavedChoice } from "./quality/saved-choice.ts";

export class SavedMark {
  private readonly kept: SavedChoice<string>;
  private readonly word: string;
  private readonly listeners = new Listeners();

  constructor(key: string, word: string) {
    this.kept = new SavedChoice(key, [word]);
    this.word = word;
  }

  readonly isSet = (): boolean => this.kept.get() === this.word;

  readonly subscribe = this.listeners.subscribe;

  set(isSet: boolean): void {
    this.kept.set(isSet ? this.word : null);
    this.listeners.tell();
  }
}

export function useSavedMark({ subscribe, isSet }: SavedMark): boolean {
  return useSyncExternalStore(subscribe, isSet, () => false);
}
