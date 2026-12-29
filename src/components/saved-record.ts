import { useSyncExternalStore } from "react";
import type { z } from "zod";

type RecordOptions<Kept> = { key: string; schema: z.ZodType<Kept>; first: Kept };

export class SavedRecord<Kept> {
  readonly #options: RecordOptions<Kept>;
  readonly #listeners = new Set<() => void>();
  #now: Kept | null = null;

  constructor(options: RecordOptions<Kept>) {
    this.#options = options;
  }

  readonly get = (): Kept => {
    this.#now ??= this.#load();
    return this.#now;
  };

  readonly getFirst = (): Kept => this.#options.first;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  };

  set(next: Kept): void {
    this.#now = next;
    try {
      localStorage.setItem(this.#options.key, JSON.stringify(next));
    } catch (error) {
      console.warn("The setting can't be saved, so it lasts until the page is closed.", error);
    }
    for (const listener of this.#listeners) {
      listener();
    }
  }

  #load(): Kept {
    const { key, schema, first } = this.#options;
    try {
      const kept = localStorage.getItem(key);
      return kept === null ? first : schema.parse(JSON.parse(kept));
    } catch {
      return first;
    }
  }
}

export function useSavedRecord<Kept>({ subscribe, get, getFirst }: SavedRecord<Kept>): Kept {
  return useSyncExternalStore(subscribe, get, getFirst);
}
