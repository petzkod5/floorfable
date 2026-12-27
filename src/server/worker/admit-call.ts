import { sql } from "kysely";

import { currentDatabase } from "../current-database.ts";
import { findSessionsLetIn } from "../people.ts";
import { changeReadingsOf } from "../readings/change-readings.ts";
import { endQuestion, endTasks, waitingFor } from "../readings/end-question.ts";
import type { TaskLog, WhichTasks } from "../readings/task-log.ts";
import { NEW_LEASE } from "./claims.ts";
import { fallBackOn, holdQuestion } from "./hold-question.ts";
import { findSavedAnswer } from "./judge.ts";
import type { Subject } from "./open-subject.ts";
import type { TakenQuestion } from "./take-question.ts";

export async function admitCall(
  question: TakenQuestion,
  { key, settingsFor }: Pick<Subject, "key" | "settingsFor">,
  callId: string,
): Promise<boolean> {
  const { claim, id, userId, look } = question;
  const isAdmitted = await changeReadingsOf(userId, async (log) => {
    await currentDatabase().deleteFrom("claude_calls").where("id", "=", callId).execute();
    const isNeeded = await endUnlessNeeded(question, key, log);
    if (isNeeded) {
      const { model } = settingsFor(look);
      await currentDatabase()
        .insertInto("claude_calls")
        .values({ id: callId, user_id: userId, question_id: id, model, claim, lease_until: NEW_LEASE })
        .execute();
    }
    return isNeeded;
  });
  return isAdmitted === true;
}

async function endUnlessNeeded(question: TakenQuestion, key: string, log: TaskLog): Promise<boolean> {
  const signedIn = await findSessionsWaiting(question);
  const held = await holdQuestion(question);
  if (!held) {
    return false;
  }
  const answerId = question.look === 1 ? await findSavedAnswer(question.userId, question.kind, key) : null;
  if (answerId !== null) {
    await endQuestion(question, { state: "done", answerId }, log);
    return false;
  }
  const withoutCall = fallBackOn(held.firstAnswerId, "signed-out");
  if (signedIn.length === 0) {
    await endQuestion(question, withoutCall, log);
    return false;
  }
  await endTasks(waitingWithoutSession(question, signedIn), withoutCall, log);
  await notePrepared(question);
  return true;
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
