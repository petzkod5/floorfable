import type { ReadingProblem } from "../../lib/readings.ts";

export type Ending =
  | { state: "done"; answerId: string; answer: "new" | "saved" | "late" }
  | { state: "done"; answerId: string; answer: "first"; insteadOf: ReadingProblem }
  | { state: "failed"; problem: ReadingProblem; answerId?: string | null };

export function fallBackOn(firstAnswerId: string | null, problem: ReadingProblem): Ending {
  return firstAnswerId === null
    ? { state: "failed", problem }
    : { state: "done", answerId: firstAnswerId, answer: "first", insteadOf: problem };
}

export function problemOf(ending: Ending): ReadingProblem | null {
  return ending.state === "failed" ? ending.problem : null;
}
