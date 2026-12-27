import { setTimeout as pause } from "node:timers/promises";

import { reportProblem } from "./report-problem.ts";

type Patience = { problem: string; longestMs: number };

export const BEFORE_A_CALL: Patience = { problem: "A step before a call has to be repeated", longestMs: 60_000 };
export const TO_SAVE: Patience = { problem: "An answer couldn't be saved yet", longestMs: 5 * 60_000 };
const NEXT_TRY_MS = 2000;

export async function keepTrying<Result>(
  work: () => Promise<Result>,
  { problem, longestMs }: Patience,
  startedAt = performance.now(),
): Promise<Result> {
  try {
    return await work();
  } catch (error) {
    if (performance.now() - startedAt > longestMs) {
      throw error;
    }
    reportProblem(problem, error);
    await pause(NEXT_TRY_MS);
    return keepTrying(work, { problem, longestMs }, startedAt);
  }
}
