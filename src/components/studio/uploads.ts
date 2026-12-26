import { uploadReplySchema } from "../../lib/api-replies.ts";
import { OWNER_HEADER } from "../../lib/fable.ts";
import { addressOf } from "../../lib/picture.ts";
import type { Picture } from "../../lib/picture.ts";
import { AppError } from "../app-error.ts";
import { RefusedError } from "../refused-error.ts";
import { request } from "../request.ts";

export type Reader = { ownerId: string; signal: AbortSignal };
type Ask<Reply> = (id: string) => Promise<Reply>;

const uploads = new WeakMap<Blob, Promise<string>>();
const builtInPictures = new Map<string, Blob>();

export async function uploadOnce(picture: Blob, reader: Reader): Promise<string> {
  const upload = uploads.get(picture) ?? sendPicture(picture, reader);
  uploads.set(picture, upload);
  try {
    return await upload;
  } catch (error) {
    uploads.delete(picture);
    throw error;
  }
}

export async function askAbout<Reply>(picture: Blob | Picture, reader: Reader, ask: Ask<Reply>): Promise<Reply> {
  if ("id" in picture) {
    return ask(picture.id);
  }
  const file = picture instanceof Blob ? picture : await openBuiltIn(addressOf(picture), reader.signal);
  try {
    return await ask(await uploadOnce(file, reader));
  } catch (error) {
    if (!(error instanceof RefusedError) || error.status !== 404) {
      throw error;
    }
    uploads.delete(file);
    return ask(await uploadOnce(file, reader));
  }
}

async function sendPicture(picture: Blob, { ownerId, signal }: Reader): Promise<string> {
  const reply = await request("/api/pictures", {
    method: "POST",
    body: picture,
    signal,
    headers: { [OWNER_HEADER]: ownerId },
  });
  return uploadReplySchema.parse(reply).id;
}

async function openBuiltIn(address: string, signal: AbortSignal): Promise<Blob> {
  const known = builtInPictures.get(address);
  if (known) {
    return known;
  }
  const response = await fetch(address, { signal });
  if (!response.ok) {
    throw new AppError("The picture of that floor plan couldn't be loaded. Try again.");
  }
  const picture = await response.blob();
  builtInPictures.set(address, picture);
  return picture;
}
