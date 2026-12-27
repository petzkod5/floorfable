import type { CallToolResult } from "@modelcontextprotocol/server";
import { z } from "zod";

import { BUSY } from "../../lib/auth-messages.ts";
import { changedFableSchema, NO_ROOM, replacedFableSchema } from "../../lib/fable.ts";
import { changesBetween, settingsOf } from "../../lib/home/changes.ts";
import type { OpenHome } from "../../lib/home/home.ts";
import { openFable, toStoredHome } from "../../lib/home/stored-home.ts";
import { getFable } from "../fables.ts";
import { changeFable, replaceFable } from "../save-fable.ts";
import type { SaveResult } from "../save-fable.ts";
import { answerCall, refuseCall } from "./tool.ts";
import type { Caller } from "./tool.ts";

export type OwnFable = { opened: OpenHome; id: string; revision: number };
export type Done = { words: string; ids: string[] };
export type Edit = { refusal: null; opened: OpenHome; done: Done[] } | { refusal: CallToolResult };
type NotSaved = Exclude<SaveResult, object>;

export const fableInput = z.string().max(100).describe("The id of the Fable, as list-fables gives it.");
export const revisionInput = z
  .int()
  .min(1)
  .describe("The revision this change is made for, as the last answer about this Fable gave it.");

const NOT_THERE = "There's no Fable with that id. list-fables gives the ids.";
const OUTDATED =
  "This Fable was changed by someone else, in the studio or through another app. Nothing was saved. Look at it again with describe-home, then decide what still makes sense.";
const NOT_SAVED: Record<NotSaved, string> = {
  outdated: OUTDATED,
  gone: NOT_THERE,
  full: NO_ROOM,
  misfit: "That floor isn't in this Fable.",
  "no-picture": "The plan picture of a floor isn't there any more, so this can't be saved.",
  "signed-out": "This app isn't connected any more. The person has to connect it again.",
  [BUSY]: "Floorfable is busy right now. Try again in a moment.",
};

export async function openOwn({ user }: Caller, id: string): Promise<OwnFable | null> {
  const fable = await getFable(user.id, id);
  return fable && { opened: openFable(fable), id: fable.id, revision: fable.revision };
}

export function refuseMissing(): CallToolResult {
  return refuseCall(NOT_THERE);
}

export function refuseOutdated(revision: number): CallToolResult {
  return refuseCall(OUTDATED, { revision });
}

export function refuseSave(why: NotSaved): CallToolResult {
  return refuseCall(NOT_SAVED[why]);
}

export async function changeOwn(
  caller: Caller,
  { fable: id, revision }: { fable: string; revision: number },
  edit: (opened: OpenHome) => Edit,
): Promise<CallToolResult> {
  const own = await openOwn(caller, id);
  if (!own) {
    return refuseMissing();
  }
  if (own.revision !== revision) {
    return refuseOutdated(own.revision);
  }
  const edited = edit(own.opened);
  if (edited.refusal) {
    return edited.refusal;
  }
  const saved = await saveOwn(caller, own, edited.opened);
  if (typeof saved === "string") {
    return refuseSave(saved);
  }
  return "content" in saved ? saved : answerCall({ fable: saved.id, revision: saved.revision, done: edited.done });
}

async function saveOwn(
  { user: owner }: Caller,
  { opened: before, id, revision }: OwnFable,
  after: OpenHome,
): Promise<SaveResult | CallToolResult> {
  const changes = changesBetween(before, after);
  if (changes && Object.keys(changes).length === 0) {
    return { id, revision };
  }
  const stamp = { revision, saveId: crypto.randomUUID() };
  if (changes) {
    const { data, error } = changedFableSchema.safeParse({ ...stamp, changes });
    return error ? refuseUnfit(error) : changeFable({ owner, id }, data);
  }
  const whole = { ...toStoredHome(after.home), settings: settingsOf(after) };
  const { data, error } = replacedFableSchema.safeParse({ ...stamp, ...whole });
  return error ? refuseUnfit(error) : replaceFable({ owner, id }, data);
}

function refuseUnfit({ issues }: z.ZodError): CallToolResult {
  return refuseCall(`That can't be saved. ${issues[0]?.message ?? ""}`.trim());
}
