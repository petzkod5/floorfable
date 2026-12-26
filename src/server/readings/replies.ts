import { BUSY } from "../../lib/auth-messages.ts";
import { MAX_UNFINISHED } from "../../lib/readings.ts";
import { failBusy, failFull, failPictureGone } from "../fable-replies.ts";
import { fail, failSignedOut } from "../requests.ts";
import { readState } from "./reading-state.ts";
import type { startReading } from "./start-reading.ts";

type NotStarted = Exclude<Awaited<ReturnType<typeof startReading>>, "started" | "known">;

const TOO_MANY = `You already have ${MAX_UNFINISHED} plans waiting to be read. Wait until one is done, or cancel one.`;
const GONE = "That reading isn't there.";
const ENDED = "That reading has ended.";

const REFUSALS: Record<NotStarted, () => Response> = {
  ended: failEnded,
  full: failFull,
  "too-many": () => fail(409, TOO_MANY),
  "no-picture": failPictureGone,
  "signed-out": failSignedOut,
  [BUSY]: failBusy,
};

export async function replyWithState(reading: { userId: string; id: string }): Promise<Response> {
  const state = await readState(reading);
  if (state === null) {
    return failNoReading();
  }
  return state === "ended" ? failEnded() : Response.json(state, { headers: { "cache-control": "private, no-store" } });
}

export function refuseReading(why: NotStarted): Response {
  return REFUSALS[why]();
}

export function failNoReading(): Response {
  return fail(404, GONE);
}

function failEnded(): Response {
  return fail(410, ENDED);
}
