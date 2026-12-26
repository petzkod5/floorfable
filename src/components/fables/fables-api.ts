import {
  fableListReplySchema,
  fableSchema,
  MAX_FABLES,
  NO_ROOM,
  OWNER_HEADER,
  savedFableReplySchema,
} from "../../lib/fable.ts";
import type { ChangedFable, Fable, FableSummary, NewFable, ReplacedFable } from "../../lib/fable.ts";
import { AppError } from "../app-error.ts";
import { RefusedError } from "../refused-error.ts";
import { request } from "../request.ts";
import { forgetLastView } from "./last-views.ts";

type SavedFable = { id: string; ownerId: string };

const PATIENCE_MS = 30_000;
const PATIENCE_WITH_MUCH_MS = 600_000;
const MOST_KEPT_ALIVE_BYTES = 60_000;

export async function requestFables(ownerId: string, signal: AbortSignal | null): Promise<FableSummary[]> {
  return fableListReplySchema.parse(await request("/api/fables", { signal, headers: ownedBy(ownerId) })).fables;
}

export async function requireRoom(ownerId: string, signal: AbortSignal): Promise<void> {
  const fables = await requestFables(ownerId, signal);
  if (fables.length >= MAX_FABLES) {
    throw new AppError(NO_ROOM);
  }
}

export async function requestFable({ id, ownerId }: SavedFable, signal: AbortSignal): Promise<Fable> {
  return fableSchema.parse(await requestOne(id, { signal, headers: ownedBy(ownerId) }));
}

export async function createFable(ownerId: string, fable: NewFable): Promise<number> {
  const reply = await request("/api/fables", savingOf({ method: "POST", ownerId }, fable));
  return savedFableReplySchema.parse(reply).revision;
}

export async function replaceFable({ id, ownerId }: SavedFable, fable: ReplacedFable): Promise<number> {
  const reply = await requestOne(id, savingOf({ method: "PUT", ownerId }, fable));
  return savedFableReplySchema.parse(reply).revision;
}

export async function changeFable({ id, ownerId }: SavedFable, changed: ChangedFable): Promise<number> {
  const reply = await requestOne(id, savingOf({ method: "PATCH", ownerId }, changed));
  return savedFableReplySchema.parse(reply).revision;
}

export async function deleteFable({ id, ownerId }: SavedFable): Promise<void> {
  await requestOne(id, { method: "DELETE", headers: ownedBy(ownerId) });
  forgetLastView(id);
}

async function requestOne(id: string, init: RequestInit): Promise<unknown> {
  try {
    return await request(`/api/fables/${id}`, init);
  } catch (error) {
    if (error instanceof RefusedError && error.reason === "gone") {
      forgetLastView(id);
    }
    throw error;
  }
}

function ownedBy(ownerId: string): Record<string, string> {
  return { [OWNER_HEADER]: ownerId };
}

function savingOf({ method, ownerId }: { method: string; ownerId: string }, save: object): RequestInit {
  const body = new Blob([JSON.stringify(save)]);
  const isSmall = body.size <= MOST_KEPT_ALIVE_BYTES;
  return {
    method,
    body,
    headers: { "content-type": "application/json", ...ownedBy(ownerId) },
    keepalive: isSmall,
    signal: AbortSignal.timeout(isSmall ? PATIENCE_MS : PATIENCE_WITH_MUCH_MS),
  };
}
