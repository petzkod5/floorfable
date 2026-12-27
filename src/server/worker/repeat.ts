import { reportProblem } from "./report-problem.ts";
import { rest } from "./rest.ts";

type Work = () => Promise<unknown>;

const AFTER_A_PROBLEM_MS = 5000;

export async function repeat(work: Work, wait: Work, stop: AbortSignal): Promise<void> {
  for await (const isWell of rounds(work, stop)) {
    await (isWell ? wait() : rest(AFTER_A_PROBLEM_MS, stop));
  }
}

export async function attempt(what: string, work: Work): Promise<boolean> {
  try {
    await work();
    return true;
  } catch (error) {
    reportProblem(what, error);
    return false;
  }
}

async function* rounds(work: Work, stop: AbortSignal): AsyncGenerator<boolean> {
  while (!stop.aborted) {
    yield attempt("A worker couldn't look for work", work);
  }
}
