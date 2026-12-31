import type { NewReading, ReadingState, TaskState } from "../../../lib/readings.ts";
import { NoAnswerError } from "../../no-answer-error.ts";
import { RefusedError } from "../../refused-error.ts";
import { SignedOutError } from "../../signed-out-error.ts";
import { BEHIND_YOUR_OWN, describeNews, NOT_ANSWERING } from "./describe-news.ts";
import { untilNextLook } from "./next-look.ts";
import { cancelReading, requestState, startReading } from "./readings-api.ts";

export type Reader = {
  ownerId: string;
  signal: AbortSignal;
  tell: (news: string | null) => void;
  onSignedOut: () => void;
};
type EndTask = (task: TaskState) => Promise<void>;

const TOO_MANY = 429;
const FIRST_LOOKS_MS = [400, 600];
const OFTEN_FOR_MS = 60_000;
const OFTEN_MS = 2000;
const SELDOM_MS = 5000;

export async function followReading(reading: NewReading, reader: Reader, onEnded: EndTask): Promise<void> {
  const { id } = reading;
  const { ownerId, signal } = reader;
  signal.throwIfAborted();
  const cancel = (): void => {
    void cancelForSure(id, ownerId);
  };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    await patiently(async () => startReading(reading, reader), reader, throwUnlessThereWillBeRoom);
    await untilAllEnded(id, reader, onEnded);
  } finally {
    signal.removeEventListener("abort", cancel);
  }
}

async function untilAllEnded(id: string, reader: Reader, onEnded: EndTask): Promise<void> {
  const handled = new Set<number>();
  for await (const { tasks } of statesOf(id, reader)) {
    const ended = tasks.filter((task) => isEnded(task) && !handled.has(task.position));
    await Promise.all(
      ended.map(async (task) => {
        await patiently(async () => onEnded(task), reader, throwUnlessSignedOut);
        handled.add(task.position);
      }),
    );
    if (handled.size === tasks.length) {
      return;
    }
  }
}

async function* statesOf(id: string, reader: Reader): AsyncGenerator<ReadingState> {
  const startedAt = performance.now();
  for (const wait of FIRST_LOOKS_MS) {
    yield nextState(id, reader, wait);
  }
  while (!reader.signal.aborted) {
    yield nextState(id, reader, performance.now() - startedAt < OFTEN_FOR_MS ? OFTEN_MS : SELDOM_MS);
  }
}

async function nextState(id: string, reader: Reader, wait: number): Promise<ReadingState> {
  await untilNextLook(wait, reader.signal);
  const state = await patiently(async () => requestState(id, reader), reader, throwUnlessSignedOut);
  reader.tell(describeNews(state));
  return state;
}

export async function patiently<Result>(
  ask: () => Promise<Result>,
  reader: Reader,
  noteProblem: (error: unknown, reader: Reader) => void,
): Promise<Result> {
  try {
    return await ask();
  } catch (error) {
    reader.signal.throwIfAborted();
    noteProblem(error, reader);
  }
  await untilNextLook(SELDOM_MS, reader.signal);
  return patiently(ask, reader, noteProblem);
}

export function throwUnlessSignedOut(error: unknown, reader: Reader): void {
  if (error instanceof SignedOutError) {
    reader.onSignedOut();
    return;
  }
  throwUnlessThereWillBeRoom(error, reader);
}

export function throwUnlessItPasses(error: unknown, { tell }: Reader): void {
  if (!willPass(error)) {
    throw error;
  }
  tell(NOT_ANSWERING);
}

function throwUnlessThereWillBeRoom(error: unknown, reader: Reader): void {
  if (error instanceof RefusedError && error.status === TOO_MANY) {
    reader.tell(BEHIND_YOUR_OWN);
    return;
  }
  throwUnlessItPasses(error, reader);
}

async function cancelForSure(id: string, ownerId: string): Promise<void> {
  try {
    await cancelReading(id, ownerId);
  } catch (error) {
    if (willPass(error)) {
      await untilNextLook(SELDOM_MS);
      await cancelForSure(id, ownerId);
    }
  }
}

export function willPass(error: unknown): boolean {
  return error instanceof NoAnswerError || (error instanceof RefusedError && error.status >= 500);
}

function isEnded({ state }: TaskState): boolean {
  return state === "done" || state === "failed";
}
