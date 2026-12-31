import { sql } from "kysely";

import type { ReadPlanReply } from "../lib/api-replies.ts";
import { currentDatabase } from "../server/current-database.ts";
import { askQuestion } from "../server/worker/ask-question.ts";
import { answerMessage } from "../server/worker/assistant/answer-message.ts";
import { takeMessage } from "../server/worker/assistant/take-message.ts";
import { prepareTask } from "../server/worker/prepare-task.ts";
import { createRoom } from "../server/worker/room.ts";
import { takeQuestion } from "../server/worker/take-question.ts";
import type { TakenQuestion } from "../server/worker/take-question.ts";
import { takeTask } from "../server/worker/take-task.ts";
import type { FakeClaude } from "./fake-claude.ts";
import type { Visitor } from "./people.ts";
import { planOf, startHome } from "./readings.ts";

const NEVER = new AbortController().signal;
const LIMITS = { callsAtOnce: 20, mostPages: 20 };

export async function prepareNext(): Promise<boolean> {
  const task = await takeTask();
  if (task) {
    await prepareTask(task);
  }
  return task !== null;
}

export async function prepareAll(): Promise<void> {
  if (await prepareNext()) {
    await prepareAll();
  }
}

export async function askNext(stop = NEVER): Promise<boolean> {
  const question = await takeQuestion(LIMITS);
  if (question) {
    await askQuestion(question, createRoom().enter(question.pages), stop);
  }
  return question !== null;
}

export async function answerNext(callsAtOnce = LIMITS.callsAtOnce): Promise<boolean> {
  const message = await takeMessage(callsAtOnce);
  if (message) {
    await answerMessage(message);
  }
  return message !== null;
}

export async function stopWhileAsking(claude: Pick<FakeClaude, "whileAsked">): Promise<void> {
  const { whileAsked } = claude;
  const stop = new AbortController();
  claude.whileAsked = async () => {
    stop.abort();
    await whileAsked?.();
  };
  await askNext(stop.signal);
  claude.whileAsked = whileAsked;
}

export async function takeAtOnce(times: number, callsAtOnce: number): Promise<TakenQuestion[]> {
  const limits = { ...LIMITS, callsAtOnce };
  const taken = await Promise.all(Array.from({ length: times }, async () => takeQuestion(limits)));
  return taken.filter((question) => question !== null);
}

export async function askAll(questions: TakenQuestion[]): Promise<void> {
  await Promise.all(
    questions.map(async (question) => askQuestion(question, createRoom().enter(question.pages), NEVER)),
  );
}

export async function work(): Promise<void> {
  if ((await prepareNext()) || (await askNext())) {
    await work();
  }
}

export async function seeWorker(isThere: boolean): Promise<void> {
  const at = isThere ? sql<Date>`clock_timestamp()` : sql<Date>`'epoch'`;
  await currentDatabase().updateTable("worker_seen").set({ at }).execute();
}

export async function loseWorker(): Promise<void> {
  await sql`UPDATE reading_tasks SET lease_until = 'epoch' WHERE claim IS NOT NULL`.execute(currentDatabase());
  await sql`UPDATE questions SET lease_until = 'epoch' WHERE claim IS NOT NULL`.execute(currentDatabase());
  await sql`UPDATE claude_calls SET lease_until = 'epoch' WHERE claim IS NOT NULL`.execute(currentDatabase());
  await sql`UPDATE assistant_messages SET lease_until = 'epoch' WHERE claim IS NOT NULL`.execute(currentDatabase());
}

export async function readPicture(person: Visitor, picture: string, more?: { again: boolean }): Promise<ReadPlanReply> {
  const reading = await startHome(person, [picture], more);
  await work();
  return planOf(person, reading);
}
