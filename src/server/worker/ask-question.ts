import { randomUUID } from "node:crypto";

import { admitCall } from "./admit-call.ts";
import { whileClaimed } from "./claims.ts";
import { failQuestion, handOver } from "./hold-question.ts";
import { BEFORE_A_CALL, keepTrying } from "./keep-trying.ts";
import { openSubject } from "./open-subject.ts";
import type { Subject } from "./open-subject.ts";
import { problemOf } from "./prepare-task.ts";
import type { Place } from "./room.ts";
import { saveOutcome } from "./save-outcome.ts";
import type { TakenQuestion } from "./take-question.ts";

type Signals = { cancelled: AbortSignal; stop: AbortSignal };

const LEAVE_LASTS_MS = 30_000;
const TO_SAVE = { problem: "An answer couldn't be saved yet", longestMs: 5 * 60_000 };

export async function askQuestion(question: TakenQuestion, place: Place, stop: AbortSignal): Promise<void> {
  try {
    await whileClaimed({ on: "questions", claim: question.claim }, async (cancelled) => {
      const subject = await openOrFail(question, place, cancelled);
      if (subject) {
        await (stop.aborted ? handOver(question) : look(question, subject, { cancelled, stop }));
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
  const call = { id: randomUUID(), key: subject.key };
  if (!(await keepTrying(async () => hasLeave(question, subject, call.id), BEFORE_A_CALL))) {
    return;
  }
  const heard = await subject.ask(question.look, signals.cancelled);
  const next = await keepTrying(async () => saveOutcome(question, call, heard), TO_SAVE);
  if (next === "look-again") {
    await (signals.stop.aborted ? handOver(question) : look({ ...question, look: 2 }, subject, signals));
  }
}

async function hasLeave(question: TakenQuestion, subject: Subject, callId: string): Promise<boolean> {
  const askedAt = performance.now();
  const isAdmitted = await admitCall(question, subject, callId);
  if (isAdmitted && performance.now() - askedAt > LEAVE_LASTS_MS) {
    throw new Error("The leave to ask Claude came too late to be used.");
  }
  return isAdmitted;
}
