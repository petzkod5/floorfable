import { setTimeout as pause } from "node:timers/promises";

import { admitCall } from "./admit-call.ts";
import { whileClaimed } from "./claims.ts";
import { failQuestion, handOver } from "./hold-question.ts";
import { openSubject } from "./open-subject.ts";
import type { Subject } from "./open-subject.ts";
import { problemOf } from "./prepare-task.ts";
import { reportProblem } from "./report-problem.ts";
import type { Place } from "./room.ts";
import { saveOutcome } from "./save-outcome.ts";
import type { TakenQuestion } from "./take-question.ts";

type Signals = { cancelled: AbortSignal; stop: AbortSignal };

const NEXT_TRY_MS = 2000;
const LONGEST_KEPT_MS = 5 * 60_000;

export async function askQuestion(question: TakenQuestion, place: Place, stop: AbortSignal): Promise<void> {
  try {
    await whileClaimed({ on: "questions", claim: question.claim }, async (cancelled) => {
      const subject = await openOrFail(question, place, cancelled);
      if (subject) {
        await look(question, subject, { cancelled, stop });
      }
    });
  } finally {
    place.leave();
  }
}

async function openOrFail(question: TakenQuestion, place: Place, cancelled: AbortSignal): Promise<Subject | null> {
  try {
    return await openSubject(question, place, cancelled);
  } catch (error) {
    if (!cancelled.aborted) {
      await failQuestion(question, problemOf(error));
    }
    return null;
  }
}

async function look(question: TakenQuestion, subject: Subject, signals: Signals): Promise<void> {
  const callId = await admitCall(question, subject);
  if (callId === null) {
    return;
  }
  const call = { id: callId, key: subject.key };
  const heard = await subject.ask(question.look, signals.cancelled);
  const next = await keepTrying(async () => saveOutcome(question, call, heard));
  if (next === "look-again") {
    await (signals.stop.aborted ? handOver(question) : look({ ...question, look: 2 }, subject, signals));
  }
}

export async function keepTrying<Result>(save: () => Promise<Result>, startedAt = performance.now()): Promise<Result> {
  try {
    return await save();
  } catch (error) {
    if (performance.now() - startedAt > LONGEST_KEPT_MS) {
      throw error;
    }
    reportProblem("An answer couldn't be saved yet", error);
    await pause(NEXT_TRY_MS);
    return keepTrying(save, startedAt);
  }
}
