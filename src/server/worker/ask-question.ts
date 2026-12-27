import type { Feature } from "../../lib/usage.ts";
import { askClaude } from "../ai/ask-claude.ts";
import { admitCall } from "./admit-call.ts";
import { whileClaimed } from "./claims.ts";
import { failQuestion, handOver } from "./hold-question.ts";
import { keepTrying } from "./keep-trying.ts";
import { openSubject } from "./open-subject.ts";
import type { Subject } from "./open-subject.ts";
import { problemOf } from "./prepare-task.ts";
import type { Place } from "./room.ts";
import { saveOutcome } from "./save-outcome.ts";
import type { TakenQuestion } from "./take-question.ts";

type Signals = { cancelled: AbortSignal; stop: AbortSignal };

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
  const { id: jobId, userId, claim } = question;
  const heard = await askClaude(
    subject.about(question.look),
    { feature: featureOf(question), userId, jobId, claim },
    async (record) => admitCall(question, subject.key, record),
    signals.cancelled,
  );
  if ("refusal" in heard) {
    return;
  }
  const next = await keepTrying(async () => saveOutcome(question, subject.key, heard), TO_SAVE);
  if (next === "look-again") {
    await (signals.stop.aborted ? handOver(question) : look({ ...question, look: 2 }, subject, signals));
  }
}

function featureOf({ kind, look: whichLook }: TakenQuestion): Feature {
  if (kind === "search") {
    return "plan-search";
  }
  if (kind === "again") {
    return "read-again";
  }
  return whichLook === 1 ? "plan-reading" : "second-look";
}
