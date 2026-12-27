import { findFloorsReplySchema, readPlanReplySchema } from "../../../lib/api-replies.ts";
import type { ReadPlanReply } from "../../../lib/api-replies.ts";
import { OWNER_HEADER } from "../../../lib/fable.ts";
import type { FoundHome } from "../../../lib/floors.ts";
import { readingStateSchema, waitingHomesReplySchema } from "../../../lib/readings.ts";
import type { FailedTry, NewReading, ReadingState, WaitingHome } from "../../../lib/readings.ts";
import { RefusedError } from "../../refused-error.ts";
import { request } from "../../request.ts";
import { PictureGoneError } from "./picture-gone-error.ts";

export type Asker = { ownerId: string; signal: AbortSignal };
type Init = Pick<RequestInit, "method" | "body" | "keepalive"> & { headers?: Record<string, string> };

const ADDRESS = "/api/readings";
const LONGEST_ANSWER_MS = 30_000;

export async function startReading(reading: NewReading, asker: Asker): Promise<void> {
  try {
    await ask(ADDRESS, asker, postOf(reading));
  } catch (error) {
    throw error instanceof RefusedError && error.status === 404 ? new PictureGoneError(error.message) : error;
  }
}

export async function requestWaitingHomes(asker: Asker): Promise<WaitingHome[]> {
  return waitingHomesReplySchema.parse(await ask(ADDRESS, asker)).homes;
}

export async function tryAgain(id: string, tries: FailedTry[], asker: Asker): Promise<void> {
  await ask(`${ADDRESS}/${id}/tries`, asker, postOf({ tries }));
}

export async function requestState(id: string, asker: Asker): Promise<ReadingState> {
  return readingStateSchema.parse(await ask(`${ADDRESS}/${id}`, asker));
}

export async function requestFoundHome(id: string, asker: Asker): Promise<FoundHome> {
  return findFloorsReplySchema.parse(await ask(`${ADDRESS}/${id}/answers/0`, asker));
}

export async function requestPlan(id: string, position: number, asker: Asker): Promise<ReadPlanReply> {
  return readPlanReplySchema.parse(await ask(`${ADDRESS}/${id}/answers/${position}`, asker));
}

export async function cancelReading(id: string, ownerId: string): Promise<void> {
  const signal = AbortSignal.timeout(LONGEST_ANSWER_MS);
  await ask(`${ADDRESS}/${id}`, { ownerId, signal }, { method: "DELETE", keepalive: true });
}

function postOf(content: object): Init {
  return { method: "POST", body: JSON.stringify(content), headers: { "content-type": "application/json" } };
}

async function ask(address: string, { ownerId, signal }: Asker, init: Init = {}): Promise<unknown> {
  return request(address, {
    ...init,
    headers: { ...init.headers, [OWNER_HEADER]: ownerId },
    signal: AbortSignal.any([signal, AbortSignal.timeout(LONGEST_ANSWER_MS)]),
  });
}
