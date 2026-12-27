import type { MessageReply } from "../../lib/assistant/conversation.ts";
import { BUSY } from "../../lib/auth-messages.ts";
import { failBusy, failGone } from "../fable-replies.ts";
import { areReadingsPaused } from "../readings/are-readings-paused.ts";
import { fail, failSignedOut } from "../requests.ts";
import type { Refusal } from "./change-message.ts";
import { readMessage } from "./read-messages.ts";

const NOT_THERE = "That message isn't there any more.";
const MOVED_ON = "That answer has already moved on.";
const UNFINISHED = "The assistant is still answering another message of yours. Wait for it, or stop it first.";

export const NEVER_STORED = { "cache-control": "private, no-store" };

export async function replyWithMessage(userId: string, id: string): Promise<Response> {
  const [message, isPaused] = await Promise.all([readMessage(userId, id), areReadingsPaused()]);
  return message
    ? Response.json({ message, isPaused } satisfies MessageReply, { headers: NEVER_STORED })
    : failNoMessage();
}

export function failNoMessage(): Response {
  return fail(404, NOT_THERE);
}

export function refuseStart(refusal: Exclude<Refusal, "outdated">): Response {
  return refusal === "gone" ? failGone() : refuseChange(refusal);
}

export function refuseChange(refusal: Refusal): Response {
  if (refusal === "gone") {
    return failNoMessage();
  }
  if (refusal === "signed-out") {
    return failSignedOut();
  }
  if (refusal === BUSY) {
    return failBusy();
  }
  return fail(409, refusal === "unfinished" ? UNFINISHED : MOVED_ON);
}
