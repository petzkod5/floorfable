import { isUnfinished } from "../../../lib/assistant/conversation.ts";
import type { ActionResult, Message, MessageReply } from "../../../lib/assistant/conversation.ts";
import { NoAnswerError } from "../../no-answer-error.ts";
import { RefusedError } from "../../refused-error.ts";
import { wait } from "../../wait.ts";
import { requestMessage, sendResults } from "./assistant-api.ts";
import type { Asker } from "./assistant-api.ts";

export type Runner = Asker & {
  perform: ((message: Message) => Promise<ActionResult[]>) | null;
  onReply: (reply: MessageReply) => void;
  onNoAnswer: () => void;
};
type Latest = { reply: MessageReply };

const NEXT_LOOK_MS = 700;
const NEXT_TRY_MS = 3000;

export async function followMessage(first: MessageReply, runner: Runner): Promise<void> {
  runner.onReply(first);
  for await (const reply of repliesAfter({ reply: first }, runner)) {
    runner.signal.throwIfAborted();
    runner.onReply(reply);
  }
}

export async function patiently<Result>(
  ask: () => Promise<Result>,
  runner: Pick<Runner, "signal"> & Partial<Pick<Runner, "onNoAnswer">>,
): Promise<Result> {
  try {
    return await ask();
  } catch (error) {
    runner.signal.throwIfAborted();
    if (!willPass(error)) {
      throw error;
    }
    runner.onNoAnswer?.();
  }
  await wait(NEXT_TRY_MS, runner.signal);
  return patiently(ask, runner);
}

export function willPass(error: unknown): boolean {
  return error instanceof NoAnswerError || (error instanceof RefusedError && error.status >= 500);
}

async function* repliesAfter(latest: Latest, runner: Runner): AsyncGenerator<MessageReply> {
  while (isUnfinished(latest.reply.message)) {
    yield nextReply(latest, runner);
  }
}

async function nextReply(latest: Latest, runner: Runner): Promise<MessageReply> {
  const { message } = latest.reply;
  latest.reply =
    message.state === "acting" && runner.perform !== null
      ? await reportResults(message, await runner.perform(message), runner)
      : await lookAgain(message, runner);
  return latest.reply;
}

async function reportResults({ id, round }: Message, results: ActionResult[], runner: Runner): Promise<MessageReply> {
  return patiently(async () => sendResults(id, { round, results }, runner), runner);
}

async function lookAgain({ id }: Message, runner: Runner): Promise<MessageReply> {
  await wait(NEXT_LOOK_MS, runner.signal);
  return patiently(async () => requestMessage(id, runner), runner);
}
