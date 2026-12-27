import { sql } from "kysely";

import { currentDatabase } from "../current-database.ts";
import { noteInterrupted } from "../readings/change-readings.ts";
import { askQuestion } from "./ask-question.ts";
import { readCallsAtOnce } from "./calls-at-once.ts";
import { prepareTask } from "./prepare-task.ts";
import { reportProblem } from "./report-problem.ts";
import { rest } from "./rest.ts";
import { createRoom } from "./room.ts";
import { waitForStorage } from "./storage-trouble.ts";
import { takeQuestion } from "./take-question.ts";
import { takeTask } from "./take-task.ts";

export type Work = () => Promise<void>;
type Running = Set<Promise<boolean>>;

const NEXT_LOOK_MS = 500;
const NEXT_CHECK_MS = 1000;
const AFTER_A_PROBLEM_MS = 5000;
const PREPARED_AT_ONCE = 4;

export async function runWorker(stop: AbortSignal): Promise<void> {
  await Promise.all([keepTaking(stop), keepLookingAfter(stop)]);
}

async function keepTaking(stop: AbortSignal): Promise<void> {
  const callsAtOnce = readCallsAtOnce();
  const room = createRoom();
  const preparing: Running = new Set();
  const asking: Running = new Set();
  let sleep = new AbortController();
  stop.addEventListener("abort", () => sleep.abort());

  async function begin(running: Running, work: Work): Promise<void> {
    const run = attempt("Something a worker did failed", work);
    running.add(run);
    await run;
    running.delete(run);
    sleep.abort();
  }

  async function takeTasks(): Promise<void> {
    const task = preparing.size < PREPARED_AT_ONCE && !stop.aborted ? await takeTask() : null;
    if (task) {
      void begin(preparing, async () => prepareTask(task));
      await takeTasks();
    }
  }

  async function takeQuestions(): Promise<void> {
    const mostPages = room.mostPages();
    const hasPlace = asking.size < callsAtOnce && room.isOpen();
    const question = hasPlace && !stop.aborted ? await takeQuestion({ callsAtOnce, mostPages }) : null;
    if (question) {
      const place = room.enter(question.pages);
      void begin(asking, async () => askQuestion(question, place, stop));
      await takeQuestions();
    }
  }

  async function takeAll(): Promise<void> {
    sleep = new AbortController();
    await waitForStorage();
    await takeTasks();
    await takeQuestions();
  }

  await repeat(takeAll, async () => rest(NEXT_LOOK_MS, sleep.signal), stop);
  await Promise.all([...preparing, ...asking]);
}

async function keepLookingAfter(stop: AbortSignal): Promise<void> {
  await repeat(lookAfterReadings, async () => rest(NEXT_CHECK_MS, stop), stop);
}

async function lookAfterReadings(): Promise<void> {
  await sql`
    UPDATE worker_seen SET at = clock_timestamp() WHERE at < clock_timestamp() - interval '15 seconds'
  `.execute(currentDatabase());
  await noteInterrupted();
}

export async function repeat(work: Work, wait: Work, stop: AbortSignal): Promise<void> {
  for await (const isWell of rounds(work, stop)) {
    await (isWell ? wait() : rest(AFTER_A_PROBLEM_MS, stop));
  }
}

async function* rounds(work: Work, stop: AbortSignal): AsyncGenerator<boolean> {
  while (!stop.aborted) {
    yield attempt("A worker couldn't look for work", work);
  }
}

export async function attempt(what: string, work: Work): Promise<boolean> {
  try {
    await work();
    return true;
  } catch (error) {
    reportProblem(what, error);
    return false;
  }
}
