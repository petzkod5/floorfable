import { randomUUID } from "node:crypto";

import { sql } from "kysely";

import type { ReadingProblem } from "../../lib/readings.ts";
import { currentDatabase } from "../current-database.ts";
import { deletePicture, deleteUnusedUploads, noteStored } from "../pictures.ts";
import { changeReadingsOf } from "../readings/change-readings.ts";
import { endTasks } from "../readings/end-question.ts";
import type { WhichTasks } from "../readings/task-log.ts";
import { isHeld } from "./claims.ts";
import { findSavedAnswer } from "./judge.ts";
import type { TakenTask } from "./take-task.ts";

export type KnownPicture = { id: string; isNew: boolean; questionKey: string };

export async function savePrepared(task: TakenTask, picture: KnownPicture): Promise<void> {
  await changeReadingsOf(task.userId, async (log) => {
    if (!(await exchangeUpload(task, picture.id))) {
      await (picture.isNew ? deletePicture(picture.id) : null);
      return;
    }
    const answerId = task.kind === "again" ? null : await findSavedAnswer(task.userId, task.kind, picture.questionKey);
    await (answerId === null
      ? waitForAnswer(task, picture.questionKey)
      : endTasks(only(task), { state: "done", answerId, whichAnswer: "saved" }, log));
    if (picture.isNew) {
      await noteStored(picture.id);
    }
    await deleteUnusedUploads(task.userId, uploadsOf(task));
  });
}

export async function saveUnprepared(task: TakenTask, problem: ReadingProblem): Promise<void> {
  await changeReadingsOf(task.userId, async (log) => {
    const keepsUpload = problem !== "unreadable-picture";
    if (await exchangeUpload(task, task.pictureId, keepsUpload)) {
      await endTasks(only(task), { state: "failed", problem }, log);
      await deleteUnusedUploads(task.userId, uploadsOf(task));
    }
  });
}

async function exchangeUpload(task: TakenTask, pictureId: string | null, keepsUpload = false): Promise<boolean> {
  const { numAffectedRows } = await sql`
    UPDATE reading_tasks AS task
    SET picture_id = ${pictureId}, upload_id = ${keepsUpload ? task.uploadId : null}, prepared_at = clock_timestamp()
    WHERE ${isHeld("task", task.claim)}
  `.execute(currentDatabase());
  return numAffectedRows === 1n;
}

async function waitForAnswer(task: TakenTask, key: string): Promise<void> {
  const openQuestion = task.kind === "again" ? null : await findOpenQuestion(task.userId, key);
  const questionId = openQuestion ?? (await addQuestion(task, key));
  await sql`
    UPDATE reading_tasks AS task
    SET state = 'prepared', question_id = ${questionId}, claim = NULL, lease_until = NULL
    WHERE ${only(task)}
  `.execute(currentDatabase());
}

async function findOpenQuestion(userId: string, key: string): Promise<string | null> {
  const open = await currentDatabase()
    .selectFrom("questions")
    .select("id")
    .where("user_id", "=", userId)
    .where("key", "=", key)
    .where("kind", "=", "floor")
    .where("state", "in", ["waiting", "asking"])
    .executeTakeFirst();
  return open?.id ?? null;
}

async function addQuestion({ userId, kind }: TakenTask, key: string): Promise<string> {
  const id = randomUUID();
  const look = kind === "again" ? 2 : 1;
  await currentDatabase().insertInto("questions").values({ id, user_id: userId, kind, key, look }).execute();
  return id;
}

function only({ claim }: TakenTask): WhichTasks {
  return sql<boolean>`task.claim = ${claim}`;
}

function uploadsOf({ uploadId }: TakenTask): string[] {
  return uploadId === null ? [] : [uploadId];
}
