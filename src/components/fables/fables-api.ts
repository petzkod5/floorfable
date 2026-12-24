import { fableListReplySchema, fableSchema, OWNER_HEADER, savedFableReplySchema } from "../../lib/fable.ts";
import type { Fable, FableChanges, FableSummary } from "../../lib/fable.ts";
import { AppError } from "../app-error.ts";
import { request } from "../request.ts";
import { SignedOutError } from "../signed-out-error.ts";

export type StoredHome = Pick<Fable, "title" | "plan" | "arrangement" | "house" | "width" | "height"> & {
  pictures: Blob[];
};
type NewFable = StoredHome & Pick<Fable, "settings"> & { ownerId: string };

type SavedFable = { id: string; ownerId: string };

export async function requestFables(ownerId: string, signal: AbortSignal | null): Promise<FableSummary[]> {
  return fableListReplySchema.parse(await request("/api/fables", { signal, headers: ownedBy(ownerId) })).fables;
}

export async function requestFable({ id, ownerId }: SavedFable, signal: AbortSignal): Promise<Fable> {
  return fableSchema.parse(await request(`/api/fables/${id}`, { signal, headers: ownedBy(ownerId) }));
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

export async function createFable(fable: NewFable): Promise<string> {
  const reply = await request("/api/fables", { method: "POST", body: formOf(fable), headers: ownedBy(fable.ownerId) });
  return savedFableReplySchema.parse(reply).id;
}

export async function replaceFable(id: string, fable: NewFable): Promise<void> {
  await request(`/api/fables/${id}`, { method: "PUT", body: formOf(fable), headers: ownedBy(fable.ownerId) });
}

export async function changeFable({ id, ownerId }: SavedFable, changes: FableChanges): Promise<void> {
  await request(`/api/fables/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
    headers: { "content-type": "application/json", ...ownedBy(ownerId) },
  });
}

export async function deleteFable({ id, ownerId }: SavedFable): Promise<void> {
  await request(`/api/fables/${id}`, { method: "DELETE", headers: ownedBy(ownerId) });
}

function ownedBy(ownerId: string): Record<string, string> {
  return { [OWNER_HEADER]: ownerId };
}

function formOf({ title, plan, arrangement, house, settings, width, height, pictures }: NewFable): FormData {
  const body = new FormData();
  body.set("title", title);
  body.set("plan", JSON.stringify(plan));
  body.set("arrangement", JSON.stringify(arrangement));
  body.set("house", JSON.stringify(house));
  body.set("settings", JSON.stringify(settings));
  body.set("width", String(width));
  body.set("height", String(height));
  for (const picture of pictures) {
    body.append("picture", picture);
  }
  return body;
}
