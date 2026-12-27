import { z } from "zod";

import { isMissingFile } from "../missing-files.ts";

const KEY = "floorfable.crashed-fables.1";
const MOST_KEPT = 100;

const crashedSchema = z.array(z.string());

let shownId: string | null = null;

export function noteShownFable(id: string | null): void {
  if (id !== shownId) {
    shownId = id;
    forgiveShownFable();
  }
}

export function noteCrash(error: unknown): void {
  if (shownId !== null && !isMissingFile(error)) {
    keep([...crashedExcept(shownId), shownId]);
  }
}

export function forgiveShownFable(): void {
  if (shownId !== null && hasCrashed(shownId)) {
    keep(crashedExcept(shownId));
  }
}

export function hasCrashed(id: string): boolean {
  return crashedFables().includes(id);
}

function crashedExcept(id: string): string[] {
  return crashedFables().filter((crashed) => crashed !== id);
}

function crashedFables(): string[] {
  try {
    return crashedSchema.parse(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
  } catch {
    return [];
  }
}

function keep(ids: string[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids.slice(-MOST_KEPT)));
  } catch (error) {
    console.warn("This browser can't remember which Fable crashed, so it may open by itself again.", error);
  }
}
