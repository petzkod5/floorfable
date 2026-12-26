import type { SaveStatus } from "./desk.ts";

const WORDS = new Map<SaveStatus, string>([
  ["unkept", "This is a sample. Change its name, roof, paint or furniture to keep it as a Fable."],
  ["saving", "Saving"],
  ["saved", "Saved"],
  ["retrying", "Not saved, trying again"],
  ["copy-refused", "Saving waits for your choice"],
]);
const FINE = new Set<SaveStatus>(["unkept", "saving", "saved"]);

export function describeStatus(status: SaveStatus): string {
  return WORDS.get(status) ?? "Not saved";
}

export function isFailing(status: SaveStatus): boolean {
  return !FINE.has(status);
}
