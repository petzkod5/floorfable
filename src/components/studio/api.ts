import { findFloorsReplySchema, readPlanReplySchema } from "../../lib/api-replies.ts";
import type { ReadPlanReply } from "../../lib/api-replies.ts";
import { OWNER_HEADER } from "../../lib/fable.ts";
import type { FoundHome } from "../../lib/floors.ts";
import { request } from "../request.ts";

export type Reader = { ownerId: string; signal: AbortSignal };
type Reading = Reader & { fableId: string | null; again: boolean };

export async function requestFloors(pages: Blob[], { ownerId, signal }: Reader): Promise<FoundHome> {
  const body = new FormData();
  for (const page of pages) {
    body.append("page", page);
  }
  const reply = await request("/api/find-floors", {
    method: "POST",
    body,
    signal,
    headers: { [OWNER_HEADER]: ownerId },
  });
  return findFloorsReplySchema.parse(reply);
}

export async function requestReading(
  picture: Blob,
  { ownerId, fableId, again, signal }: Reading,
): Promise<ReadPlanReply> {
  const body = new FormData();
  body.set("plan", picture);
  if (again) {
    body.set("again", "yes");
  }
  if (fableId !== null) {
    body.set("fable", fableId);
  }
  const reply = await request("/api/read-plan", {
    method: "POST",
    body,
    signal,
    headers: { [OWNER_HEADER]: ownerId },
  });
  return readPlanReplySchema.parse(reply);
}
