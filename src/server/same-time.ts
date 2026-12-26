import { AsyncLocalStorage } from "node:async_hooks";
import { setTimeout as pause } from "node:timers/promises";

const SHORTEST_ANSWER_MS = 500;
const HIDES_THE_REST_MS = 300;

const answers = new AsyncLocalStorage<{ notBefore: number }>();

export async function hideWorkTime<Result>(work: () => Promise<Result>): Promise<Result> {
  const answer = { notBefore: performance.now() + SHORTEST_ANSWER_MS };
  const result = await answers.run(answer, work);
  await pause(Math.max(0, answer.notBefore - performance.now()));
  return result;
}

export function hideTheRest(): void {
  const answer = answers.getStore();
  if (answer) {
    answer.notBefore = Math.max(answer.notBefore, performance.now() + HIDES_THE_REST_MS);
  }
}
