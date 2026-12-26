import { BUSY } from "../lib/auth-messages.ts";
import { ClaudeError } from "./claude-error.ts";
import { PAGE_TILES } from "./find-floors.ts";
import { prepareImage, UnreadableImageError } from "./image.ts";
import type { PictureForClaude, PreparedImage } from "./image.ts";
import { MayNotAskError } from "./may-not-ask-error.ts";
import { TooManyPixelsError } from "./open-picture.ts";
import type { SignedInUser } from "./people.ts";
import {
  deletePicture,
  findPrepared,
  findUpload,
  PictureGoneError,
  replaceUpload,
  reservePrepared,
} from "./pictures.ts";
import type { FileRow } from "./pictures.ts";
import { readFile, storeFile } from "./storage.ts";

export type KeptPicture = PictureForClaude & { id: string };
type Reader = { user: SignedInUser; signal: AbortSignal };

export async function openKeptPicture(id: string, reader: Reader): Promise<KeptPicture> {
  const { user } = reader;
  const known = await findPrepared(user.id, id);
  if (known) {
    const { key, ...picture } = known;
    return { ...picture, data: await readFile(key) };
  }
  const upload = await requireUpload(id, user);
  return keep(upload, await prepare(upload, reader), reader);
}

export async function preparePages(ids: string[], { user, signal }: Reader): Promise<PreparedImage[]> {
  return Array.fromAsync(ids, async (id) => {
    const { key } = await requireUpload(id, user);
    return prepareImage({ bytes: async () => readFile(key) }, { maxTiles: PAGE_TILES, signal });
  });
}

async function requireUpload(id: string, user: SignedInUser): Promise<FileRow> {
  const upload = await findUpload(user.id, id);
  if (!upload) {
    throw new PictureGoneError("There is no such upload.");
  }
  return upload;
}

async function prepare({ id, key }: FileRow, { signal }: Reader): Promise<PictureForClaude> {
  try {
    const { data, type, width, height } = await prepareImage({ bytes: async () => readFile(key) }, { signal });
    return { data, type, width, height };
  } catch (error) {
    if (error instanceof UnreadableImageError || error instanceof TooManyPixelsError) {
      await deletePicture(id);
    }
    throw error;
  }
}

async function keep(upload: FileRow, picture: PictureForClaude, { user, signal }: Reader): Promise<KeptPicture> {
  const { data, ...look } = picture;
  const size = data.byteLength;
  const { id, key } = requireRow(await reservePrepared(user, upload.id, { ...look, size }));
  try {
    await storeFile(key, { content: data, size, type: look.type }, signal);
    await replaceUpload(upload.id, id);
    return { id, ...picture };
  } catch (error) {
    await deletePicture(id);
    throw error;
  }
}

function requireRow(row: FileRow | "signed-out" | typeof BUSY): FileRow {
  if (row === BUSY) {
    throw new ClaudeError("busy");
  }
  if (row === "signed-out") {
    throw new MayNotAskError();
  }
  return row;
}
