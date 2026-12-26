import { setTimeout as pause } from "node:timers/promises";

import { EmailError } from "./email-error.ts";
import { sendEmail } from "./email.ts";
import type { Email } from "./email.ts";

type Kind = "password link" | "anything else" | "password changed" | "invite";

const MOST_WAITING = 50;
const IN_THE_BACKGROUND_MS = [5000, 20_000, 60_000];
const WAITS_MS: Record<Kind, number[]> = {
  "password link": IN_THE_BACKGROUND_MS,
  "anything else": IN_THE_BACKGROUND_MS,
  "password changed": IN_THE_BACKGROUND_MS,
  invite: [2000],
};

const waiting: Record<Kind, number> = { "password link": 0, "anything else": 0, "password changed": 0, invite: 0 };

export async function sendPatiently(kind: Kind, email: Email): Promise<void> {
  try {
    await sendEmail(email);
  } catch (error) {
    if (!isWorthAnotherTry(error) || waiting[kind] >= MOST_WAITING) {
      throw error;
    }
    waiting[kind] += 1;
    try {
      await tryAgain(email, WAITS_MS[kind]);
    } finally {
      waiting[kind] -= 1;
    }
  }
}

async function tryAgain(email: Email, [waitMs, ...laterMs]: number[]): Promise<void> {
  await pause(waitMs, undefined, { ref: false });
  try {
    await sendEmail(email);
  } catch (error) {
    if (laterMs.length === 0 || !isWorthAnotherTry(error)) {
      throw error;
    }
    await tryAgain(email, laterMs);
  }
}

function isWorthAnotherTry(error: unknown): boolean {
  return error instanceof EmailError && error.isWorthAnotherTry;
}
