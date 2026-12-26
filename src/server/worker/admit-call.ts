import { randomUUID } from "node:crypto";

import { sql } from "kysely";

import { currentDatabase } from "../current-database.ts";
import { findSessionsLetIn } from "../people.ts";
import { changeReadingsOf } from "../readings/change-readings.ts";
import { endQuestion, endTasks, waitingFor } from "../readings/end-question.ts";
import type { WhichTasks } from "../readings/task-log.ts";
import { fallBackOn, holdQuestion } from "./hold-question.ts";
import { findSavedAnswer } from "./judge.ts";
import type { Subject } from "./open-subject.ts";
import type { TakenQuestion } from "./take-question.ts";

export async function admitCall(
  question: TakenQuestion,
  { key, settingsFor }: Pick<Subject, "key" | "settingsFor">,
): Promise<string | null> {
  const { id, userId, kind, look } = question;
  const admitted = await changeReadingsOf(userId, async (log) => {
    const signedIn = await findSessionsWaiting(question);
    const held = await holdQuestion(question);
    if (!held) {
      return null;
    }
    const answerId = look === 1 ? await findSavedAnswer(userId, kind, key) : null;
    if (answerId !== null) {
      await endQuestion(question, { state: "done", answerId }, log);
      return null;
    }
    const withoutCall = fallBackOn(held.firstAnswerId, "signed-out");
    if (signedIn.length === 0) {
      await endQuestion(question, withoutCall, log);
      return null;
    }
    await endTasks(waitingWithoutSession(question, signedIn), withoutCall, log);
    await notePrepared(question);
    return addCall({ id: randomUUID(), user_id: userId, question_id: id, model: settingsFor(look).model });
  });
  return admitted === "no-account" ? null : admitted;
}

async function findSessionsWaiting(question: TakenQuestion): Promise<string[]> {
  const { rows } = await sql<{ sessionId: string }>`
    SELECT DISTINCT task.session_id AS "sessionId" FROM reading_tasks AS task WHERE ${waitingFor(question)}
  `.execute(currentDatabase());
  return findSessionsLetIn(
    question.userId,
    rows.map(({ sessionId }) => sessionId),
  );
}

function waitingWithoutSession(question: TakenQuestion, signedIn: string[]): WhichTasks {
  return sql<boolean>`${waitingFor(question)} AND NOT task.session_id = ANY(${signedIn})`;
}

async function notePrepared(question: TakenQuestion): Promise<void> {
  await sql`
    UPDATE reading_tasks AS task SET state = 'prepared', prepared_at = clock_timestamp()
    WHERE ${waitingFor(question)} AND task.state = 'waiting'
  `.execute(currentDatabase());
}

async function addCall(call: { id: string; user_id: string; question_id: string; model: string }): Promise<string> {
  await currentDatabase().insertInto("claude_calls").values(call).execute();
  return call.id;
}
