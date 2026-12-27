import type { ReadingState } from "../../../lib/readings.ts";

export const NOT_ANSWERING = "Floorfable isn't answering. Trying again.";
export const BEHIND_YOUR_OWN = "Waiting until fewer of your other plans are being read.";
const PAUSED = "Readings are paused right now. Yours will go on by itself.";
const WAITING = "Waiting for its turn.";

export function describeNews({ tasks, homesAhead, isPaused }: ReadingState): string | null {
  const unfinished = tasks.filter(({ state }) => state !== "done" && state !== "failed");
  if (unfinished.length === 0 || unfinished.some(({ state }) => state !== "waiting")) {
    return null;
  }
  if (isPaused) {
    return PAUSED;
  }
  return homesAhead === 0 ? WAITING : `${WAITING} ${homesAhead} ${homesAhead === 1 ? "home is" : "homes are"} ahead.`;
}
