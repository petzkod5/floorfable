import { BUSY } from "../../lib/auth-messages.ts";
import { failBusy, failGone } from "../fable-replies.ts";
import { fail, failSignedOut } from "../requests.ts";
import { readDesignLimits } from "./design-limits.ts";
import { readDesignState } from "./design-state.ts";
import type { Start } from "./start-design.ts";

type NotStarted = Exclude<Start, "started" | "known">;

const ONE_AT_A_TIME = "A design of yours is already being made. Wait until it's done, or cancel it.";

const REFUSALS: Record<NotStarted, () => Response> = {
  ended: failNoDesign,
  gone: failGone,
  "one-at-a-time": () => fail(409, ONE_AT_A_TIME),
  "too-many": failTooMany,
  "signed-out": failSignedOut,
  [BUSY]: failBusy,
};

export async function replyWithDesign(design: { userId: string; id: string }): Promise<Response> {
  const state = await readDesignState(design);
  return state ? Response.json(state, { headers: { "cache-control": "private, no-store" } }) : failNoDesign();
}

export function refuseDesign(why: NotStarted): Response {
  return REFUSALS[why]();
}

export function failNoDesign(): Response {
  return fail(404, "That design isn't there any more. Start a new one.");
}

function failTooMany(): Response {
  const { designsPerDay } = readDesignLimits();
  return designsPerDay === 0
    ? fail(429, "Designs are switched off here.")
    : fail(
        429,
        `You've had ${designsPerDay} ${designsPerDay === 1 ? "design" : "designs"} in the last 24 hours, which is the most. Try again later.`,
      );
}
