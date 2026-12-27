import { isUnfinished } from "../../../lib/assistant/conversation.ts";
import type { Message } from "../../../lib/assistant/conversation.ts";
import type { Offer } from "./bench.ts";
import { describeProblem } from "./describe-problem.ts";

export type Said = { words: string; count: number };
export type ChatState = {
  fableId: string | null;
  status: "unread" | "loading" | "ready" | "failed";
  messages: Message[];
  draft: string;
  running: string | null;
  news: string | null;
  problem: string | null;
  offers: Offer[];
  said: Said;
};

export const EMPTY_CHAT: ChatState = {
  fableId: null,
  status: "unread",
  messages: [],
  draft: "",
  running: null,
  news: null,
  problem: null,
  offers: [],
  said: { words: "", count: 0 },
};

export function newMessage(id: string, words: string): Message {
  return { id, words, state: "waiting", round: 0, wanted: [], steps: [], answer: null, problem: null };
}

export function putMessage(messages: Message[], message: Message): Message[] {
  return messages.some(({ id }) => id === message.id)
    ? messages.map((one) => (one.id === message.id ? message : one))
    : [...messages, message];
}

export function resume(messages: Message[], id: string): Message[] {
  return messages.map((message) => (message.id === id ? { ...message, state: "waiting" } : message));
}

export function endingOf({ state, answer, problem }: Message): string | null {
  if (state === "done") {
    return answer;
  }
  if (state === "paused") {
    return "The assistant has done a lot for this message and isn't finished. Choose whether it goes on.";
  }
  return state === "failed" ? describeProblem(problem) : null;
}

export function findUnfinished(messages: Message[]): Message | undefined {
  return messages.find((message) => isUnfinished(message));
}
