import { uploadReplySchema } from "../../../lib/api-replies.ts";
import { OWNER_HEADER } from "../../../lib/fable.ts";
import { addressOf, isDrawnHere } from "../../../lib/picture.ts";
import type { Picture } from "../../../lib/picture.ts";
import { AppError } from "../../app-error.ts";
import { request } from "../../request.ts";
import { PictureGoneError } from "./picture-gone-error.ts";

type Sender = { ownerId: string; signal: AbortSignal };
type KeptPicture = Extract<Picture, { id: string }>;

const uploads = new WeakMap<Blob, Promise<string>>();
const builtInPictures = new Map<string, Blob>();

export async function withUploads(
  pictures: (Blob | Picture)[],
  sender: Sender,
  read: (ids: string[]) => Promise<void>,
): Promise<void> {
  const files = await Promise.all(pictures.map(async (picture) => openPicture(picture, sender.signal)));
  try {
    await read(await uploadAll(files, sender));
  } catch (error) {
    const sent = files.filter((file) => file instanceof Blob);
    if (!(error instanceof PictureGoneError) || sent.length === 0) {
      throw error;
    }
    for (const file of sent) {
      uploads.delete(file);
    }
    await read(await uploadAll(files, sender));
  }
}

async function uploadAll(files: (Blob | KeptPicture)[], sender: Sender): Promise<string[]> {
  return Promise.all(files.map(async (file) => (file instanceof Blob ? uploadOnce(file, sender) : file.id)));
}

async function uploadOnce(picture: Blob, sender: Sender): Promise<string> {
  const upload = uploads.get(picture) ?? sendPicture(picture, sender);
  uploads.set(picture, upload);
  try {
    return await upload;
  } catch (error) {
    uploads.delete(picture);
    throw error;
  }
}

async function sendPicture(picture: Blob, { ownerId, signal }: Sender): Promise<string> {
  const reply = await request("/api/pictures", {
    method: "POST",
    body: picture,
    signal,
    headers: { [OWNER_HEADER]: ownerId },
  });
  return uploadReplySchema.parse(reply).id;
}

async function openPicture(picture: Blob | Picture, signal: AbortSignal): Promise<Blob | KeptPicture> {
  if (picture instanceof Blob || "id" in picture) {
    return picture;
  }
  if (isDrawnHere(picture)) {
    throw new AppError("This floor was drawn here, so there's no plan to read.");
  }
  return openBuiltIn(addressOf(picture), signal);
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
