import type { ActionResult, Message, Wanted } from "../../../lib/assistant/conversation.ts";
import { AppError } from "../../app-error.ts";
import { wait } from "../../wait.ts";
import type { Bench, Hands } from "./bench.ts";
import { OTHER_HOME } from "./describe-problem.ts";
import { performWanted } from "./perform-wanted.ts";
import type { Run } from "./run.ts";

type Work = Pick<Bench, "ownerId" | "offer"> & {
  run: Run;
  look: () => { hands: Hands; fableId: () => string | null };
  onStep: () => void;
};

const BETWEEN_ACTIONS_MS = 60;

export async function performAll({ wanted: all }: Message, work: Work): Promise<ActionResult[]> {
  async function* results(): AsyncGenerator<ActionResult> {
    for (const wanted of all) {
      yield performOne(wanted, work);
    }
  }
  return Array.fromAsync(results());
}

async function performOne(wanted: Wanted, { run, ownerId, offer, look, onStep }: Work): Promise<ActionResult> {
  const { signal } = run.controller;
  if (!document.hidden) {
    await wait(BETWEEN_ACTIONS_MS, signal);
  }
  signal.throwIfAborted();
  const { hands, fableId } = look();
  if (fableId() !== run.fable) {
    throw new AppError(OTHER_HOME);
  }
  const result = await performWanted(wanted, { ...hands, ownerId, signal, message: run.id, offer });
  run.unreported.steps.push(result.step);
  onStep();
  return result;
}
