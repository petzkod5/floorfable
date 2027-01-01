import { AppError } from "../../app-error.ts";
import { changeFable, createFable, replaceFable } from "../../fables/fables-api.ts";
import { RefusedError } from "../../refused-error.ts";
import { SignedOutError } from "../../signed-out-error.ts";
import { toStoredHome } from "../stored-home.ts";
import type { Outcome, Save } from "./desk.ts";
import { changesBetween, settingsOf } from "./work.ts";
import type { Work } from "./work.ts";

type Failure = Exclude<Outcome, { kind: "saved" }>;

const WORTH_ANOTHER_TRY = new Set([408, 425, 429]);

export async function sendSave(ownerId: string, save: Save<Work>): Promise<Outcome> {
  try {
    return { kind: "saved", revision: await send(ownerId, save) };
  } catch (error) {
    return outcomeOf(error);
  }
}

async function send(ownerId: string, { id, revision, saveId, before, work, copyOf }: Save<Work>): Promise<number> {
  const taken = work.home.floors.flatMap(({ task }) => task ?? []);
  const changes = before && changesBetween(before, work);
  if (revision !== null && changes) {
    return changeFable({ id, ownerId }, { revision, saveId, taken, changes });
  }
  const fable = { ...toStoredHome(work.home), settings: settingsOf(work) };
  return revision === null
    ? createFable(ownerId, { id, saveId, taken, copyOf, ...fable })
    : replaceFable({ id, ownerId }, { revision, saveId, taken, ...fable });
}

export function outcomeOf(error: unknown): Failure {
  if (error instanceof SignedOutError) {
    return { kind: "signed-out" };
  }
  if (error instanceof RefusedError && error.reason) {
    return { kind: error.reason };
  }
  if (error instanceof RefusedError && error.status < 500 && !WORTH_ANOTHER_TRY.has(error.status)) {
    return { kind: "refused", why: error.message };
  }
  if (!(error instanceof AppError)) {
    console.error(error);
  }
  return { kind: "unsure" };
}
