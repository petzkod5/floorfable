import { readLevel } from "../../lib/quality.ts";

export class SavedChoice<Level extends string> {
  private readonly key: string;
  private readonly levels: readonly Level[];
  private chosen: Level | null | undefined;

  constructor(key: string, levels: readonly Level[]) {
    this.key = key;
    this.levels = levels;
  }

  get(): Level | null {
    if (this.chosen === undefined) {
      this.chosen = this.load();
    }
    return this.chosen;
  }

  set(chosen: Level | null): void {
    this.chosen = chosen;
    try {
      if (chosen === null) {
        localStorage.removeItem(this.key);
      } else {
        localStorage.setItem(this.key, chosen);
      }
    } catch (error) {
      console.warn("The setting can't be saved, so it lasts until the page is closed.", error);
    }
  }

  private load(): Level | null {
    try {
      return readLevel(this.levels, localStorage.getItem(this.key));
    } catch {
      return null;
    }
  }
}
