import { findFloorsReplySchema, readPlanReplySchema } from "../../lib/api-replies.ts";
import type { ReadPlanReply } from "../../lib/api-replies.ts";
import { OWNER_HEADER } from "../../lib/fable.ts";
import type { FoundHome } from "../../lib/floors.ts";
import type { Picture } from "../../lib/picture.ts";
import { request } from "../request.ts";
import { askAbout, uploadOnce } from "./uploads.ts";
import type { Reader } from "./uploads.ts";

type Reading = Reader & { fableId: string | null; again: boolean };

export async function uploadPages(pages: Blob[], reader: Reader): Promise<string[]> {
  return Promise.all(pages.map(async (page) => uploadOnce(page, reader)));
}

export async function requestFloors(pages: string[], reader: Reader): Promise<FoundHome> {
  return findFloorsReplySchema.parse(await ask("/api/find-floors", { pages }, reader));
}

export async function requestReading(
  picture: Blob | Picture,
  { fableId, again, ...reader }: Reading,
): Promise<ReadPlanReply> {
  return askAbout(picture, reader, async (id) =>
    readPlanReplySchema.parse(await ask("/api/read-plan", { picture: id, fable: fableId, again }, reader)),
  );
}

async function ask(address: string, question: object, { ownerId, signal }: Reader): Promise<unknown> {
  return request(address, {
    method: "POST",
    body: JSON.stringify(question),
    signal,
    headers: { "content-type": "application/json", [OWNER_HEADER]: ownerId },
  });
}
