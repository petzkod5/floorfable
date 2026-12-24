import {
  fableListReplySchema,
  fableSchema,
  MAX_FABLES,
  NO_ROOM,
  OWNER_HEADER,
  savedFableReplySchema,
} from "../../lib/fable.ts";
import type { ChangedFable, Fable, FableSummary, NewFableStamp, ReplacedFableStamp } from "../../lib/fable.ts";
import { AppError } from "../app-error.ts";
import { RefusedError } from "../refused-error.ts";
import { request } from "../request.ts";
import { SignedOutError } from "../signed-out-error.ts";
import { forgetLastView } from "./last-views.ts";

export type StoredHome = Pick<Fable, "title" | "plan" | "arrangement" | "house" | "width" | "height"> & {
  pictures: Blob[];
};
type WholeFable = StoredHome & Pick<Fable, "settings">;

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

export async function requestSavedPicture(
  { id, ownerId }: SavedFable,
  floor: number,
  signal: AbortSignal,
): Promise<Blob> {
  return requestPicture(`/api/fables/${id}/picture?floor=${floor}`, { signal, headers: ownedBy(ownerId) });
}

export async function requestPicture(address: string, init: RequestInit = {}): Promise<Blob> {
  const response = await fetch(address, init);
  if (response.status === 401) {
    throw new SignedOutError("Sign in again to open that floor plan.");
  }
  if (!response.ok) {
    throw new AppError("The picture of that floor plan couldn't be loaded. Try again.");
  }
  return response.blob();
}

export async function createFable(ownerId: string, stamp: NewFableStamp, fable: WholeFable): Promise<number> {
  const reply = await request("/api/fables", wholeOf({ method: "POST", ownerId, body: formOf(stamp, fable) }));
  return savedFableReplySchema.parse(reply).revision;
}

export async function replaceFable(
  { id, ownerId }: SavedFable,
  stamp: ReplacedFableStamp,
  fable: WholeFable,
): Promise<number> {
  const reply = await requestOne(id, wholeOf({ method: "PUT", ownerId, body: formOf(stamp, fable) }));
  return savedFableReplySchema.parse(reply).revision;
}

export async function changeFable({ id, ownerId }: SavedFable, changed: ChangedFable): Promise<number> {
  const body = new Blob([JSON.stringify(changed)]);
  const isSmall = body.size <= MOST_KEPT_ALIVE_BYTES;
  const reply = await requestOne(id, {
    method: "PATCH",
    body,
    headers: { "content-type": "application/json", ...ownedBy(ownerId) },
    keepalive: isSmall,
    signal: AbortSignal.timeout(isSmall ? PATIENCE_MS : PATIENCE_WITH_MUCH_MS),
  });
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

type Whole = { method: "POST" | "PUT"; ownerId: string; body: FormData };

function wholeOf({ method, ownerId, body }: Whole): RequestInit {
  return { method, body, signal: AbortSignal.timeout(PATIENCE_WITH_MUCH_MS), headers: ownedBy(ownerId) };
}

function formOf(stamp: NewFableStamp | ReplacedFableStamp, { title, pictures, ...parts }: WholeFable): FormData {
  const body = new FormData();
  body.set("title", title);
  for (const [name, value] of Object.entries(stamp)) {
    body.set(name, String(value));
  }
  for (const [name, value] of Object.entries(parts)) {
    body.set(name, JSON.stringify(value));
  }
  for (const picture of pictures) {
    body.append("picture", picture);
  }
  return body;
}
