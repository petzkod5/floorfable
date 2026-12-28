import type { CallToolResult } from "@modelcontextprotocol/server";
import { z } from "zod";

import { readPlanReplySchema } from "../../lib/api-replies.ts";
import type { ReadPlanReply } from "../../lib/api-replies.ts";
import { BUSY } from "../../lib/auth-messages.ts";
import { titleOf } from "../../lib/home/changes.ts";
import type { Home } from "../../lib/home/home.ts";
import { idSchema } from "../../lib/id.ts";
import { MAX_UNFINISHED, newReadingSchema } from "../../lib/readings.ts";
import type { NewHome, ReadingProblem } from "../../lib/readings.ts";
import { findTaskAnswer } from "../readings/reading-answer.ts";
import { readState } from "../readings/reading-state.ts";
import { startReading } from "../readings/start-reading.ts";
import { refuseSave } from "./own-fable.ts";
import { answerCall, refuseCall } from "./tool.ts";
import type { Caller } from "./tool.ts";

type NotStarted = Exclude<Awaited<ReturnType<typeof startReading>>, "started" | "known">;

export const readingInput = z.string().max(100).describe("The id of the reading, as read-plan-again gave it.");

const NO_READING = "There's no finished reading with that id.";
const PROBLEMS: Record<ReadingProblem, string> = {
  busy: "Claude is busy right now. Try again in a few minutes.",
  unreachable: "Claude can't be reached right now. Try again in a few minutes.",
  "spend-limit": "Readings are paused.",
  misconfigured: "Floorfable can't read plans right now. Try again later.",
  declined: "Claude declined to read this picture.",
  "too-detailed": "This plan is too detailed to read in one go.",
  "bad-answer": "The plan came back incomplete.",
  "unusable-plan": "No home could be built from the new reading, so the old one stays.",
  "unreadable-picture": "The picture of the plan couldn't be opened.",
  "signed-out": "The app was disconnected before the plan was read.",
  interrupted: "Something interrupted the reading. Try again.",
};

export async function readAgain(
  { user }: Caller,
  home: Home,
  floor: NewHome["floors"][number],
): Promise<CallToolResult> {
  const id = crypto.randomUUID();
  const { data } = newReadingSchema.safeParse({
    kind: "home",
    id,
    title: titleOf(home),
    roof: home.roof,
    fable: home.id,
    again: true,
    floors: [floor],
  });
  if (!data) {
    return refuseCall("This floor can't be read again.");
  }
  const outcome = await startReading(user, data);
  return outcome === "started" || outcome === "known"
    ? answerCall({ reading: id, state: "waiting", next: "Ask check-reading in about a minute." })
    : refuseStart(outcome);
}

export async function checkReading({ user }: Caller, reading: string): Promise<CallToolResult> {
  const id = idSchema.safeParse(reading).data;
  const state = id === undefined ? null : await readState({ userId: user.id, id });
  const task = state === null || state === "ended" ? undefined : state.tasks[0];
  if (state === null || state === "ended" || !task) {
    return refuseCall("There's no reading with that id.");
  }
  return answerCall({
    reading: id,
    state: task.state,
    problem: task.problem && PROBLEMS[task.problem],
    homesAhead: state.homesAhead,
    ...(state.isPaused && { note: "Readings are paused right now. It goes on by itself later." }),
  });
}

export async function findReadPlan({ user }: Caller, reading: string): Promise<ReadPlanReply | null> {
  const id = idSchema.safeParse(reading).data;
  const answer = id === undefined ? null : await findTaskAnswer({ userId: user.id, readingId: id, position: 0 });
  return readPlanReplySchema.safeParse(answer).data ?? null;
}

export function refuseReading(): CallToolResult {
  return refuseCall(NO_READING);
}

function refuseStart(why: NotStarted): CallToolResult {
  if (why === "too-many") {
    return refuseCall(`${MAX_UNFINISHED} homes are being read already. Try again when one of them is done.`);
  }
  if (why === "ended") {
    return refuseCall(NO_READING);
  }
  return why === BUSY ? refuseSave(BUSY) : refuseSave(why);
}
