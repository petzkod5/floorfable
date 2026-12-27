import { readCallsAtOnce } from "../calls-at-once.ts";
import { rest } from "../rest.ts";
import { attempt, repeat } from "../run-worker.ts";
import { answerMessage } from "./answer-message.ts";
import { takeMessage } from "./take-message.ts";
import type { TakenMessage } from "./take-message.ts";

const NEXT_LOOK_MS = 500;

export async function keepAnswering(stop: AbortSignal): Promise<void> {
  const callsAtOnce = readCallsAtOnce();
  const answering = new Set<Promise<boolean>>();

  async function begin(message: TakenMessage): Promise<void> {
    const answer = attempt("An answer of the assistant failed", async () => answerMessage(message));
    answering.add(answer);
    await answer;
    answering.delete(answer);
  }

  async function takeAll(): Promise<void> {
    const message = stop.aborted ? null : await takeMessage(callsAtOnce);
    if (message) {
      void begin(message);
      await takeAll();
    }
  }

  await repeat(takeAll, async () => rest(NEXT_LOOK_MS, stop), stop);
  await Promise.all(answering);
}
