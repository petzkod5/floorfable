import type { SaveStatus } from "./desk.ts";

const WORDS = new Map<SaveStatus, string>([
  ["unkept", "Not a Fable yet. It's saved once you change something."],
  ["saving", "Saving"],
  ["saved", "Saved"],
  ["retrying", "Not saved, trying again"],
]);

export function describeStatus(status: SaveStatus): string {
  return WORDS.get(status) ?? "Not saved";
}

export function isFailing(status: SaveStatus): boolean {
  return status === "retrying" || !WORDS.has(status);
}
