import { noteLostDesigns } from "../../designs/change-designs.ts";
import { readCallsAtOnce } from "../calls-at-once.ts";
import { rest } from "../rest.ts";
import { attempt, repeat } from "../run-worker.ts";
import { takeDesign } from "./take-design.ts";
import type { TakenDesign } from "./take-design.ts";
import { workOnDesign } from "./work-on-design.ts";

const NEXT_LOOK_MS = 1000;

export async function keepDesigning(stop: AbortSignal): Promise<void> {
  const callsAtOnce = readCallsAtOnce();
  const designing = new Set<Promise<boolean>>();

  async function begin(taken: TakenDesign): Promise<void> {
    const work = attempt("Something a worker did for a design failed", async () => workOnDesign(taken));
    designing.add(work);
    await work;
    designing.delete(work);
  }

  async function takeAll(): Promise<void> {
    const taken = stop.aborted ? null : await takeDesign(callsAtOnce);
    if (taken) {
      void begin(taken);
      await takeAll();
    }
  }

  async function lookAround(): Promise<void> {
    await noteLostDesigns();
    await takeAll();
  }

  await repeat(lookAround, async () => rest(NEXT_LOOK_MS, stop), stop);
  await Promise.all(designing);
}
