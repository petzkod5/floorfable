import type { Amount, Newcomers, UseName } from "../../../lib/usage.ts";
import { describeNumber } from "../describe-number.ts";

type UseWords = { name: string; counts: string };

export const USE_WORDS: Record<UseName, UseWords> = {
  visited: { name: "Visits", counts: "Once a day for each person" },
  "reading-started": { name: "Readings started", counts: "Searches for floors, homes, and plans read again" },
  "reading-ended": { name: "Floors and searches ended", counts: "Also failed, cancelled and repeated ones" },
  "fable-saved": { name: "New Fables saved", counts: "Also the sample, duplicates and homes drawn here" },
  "fable-opened": { name: "Fables opened", counts: "Once a day for each Fable, also when the app opens it" },
  "fable-edited": { name: "Fables changed", counts: "Once a day for each Fable" },
  "fable-deleted": { name: "Fables deleted", counts: "" },
  "stores-browsed": { name: "Looks through the stores", counts: "Once a day for each person" },
  "design-ended": { name: "Designs ended", counts: "Also failed and cancelled ones" },
};

export const STEPS: { step: keyof Newcomers; name: string }[] = [
  { step: "joined", name: "Joined" },
  { step: "started", name: "Started reading a home" },
  { step: "gotFloor", name: "Got at least one floor" },
  { step: "saved", name: "Saved a Fable from it" },
  { step: "edited", name: "Edited that Fable" },
  { step: "cameBack", name: "Came back in a later week than that" },
];

export function describeAmount({ people, times }: Amount): string {
  if (times === 0) {
    return "none";
  }
  if (people === null) {
    return times === 1 ? "1 time" : `${describeNumber(times)} times`;
  }
  const who = people === 1 ? "1 person" : `${describeNumber(people)} people`;
  return `${describeNumber(times)} by ${people === 0 ? "deleted accounts" : who}`;
}

export function describePeople(people: Amount["people"]): string {
  return people === null ? "Not kept" : describeNumber(people);
}
