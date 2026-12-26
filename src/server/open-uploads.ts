import { BUSY } from "../lib/auth-messages.ts";
import { ClaudeError } from "./claude-error.ts";
import { PAGE_TILES } from "./find-floors.ts";
import { prepareImage, UnreadableImageError } from "./image.ts";
import type { PictureForClaude, PreparedImage } from "./image.ts";
import { MayNotAskError } from "./may-not-ask-error.ts";
import { TooManyPixelsError } from "./open-picture.ts";
import type { SignedInUser } from "./people.ts";
import { waitForTurn } from "./picture-line.ts";
import {
  deletePicture,
  findPrepared,
  findUpload,
  PictureGoneError,
  replaceUpload,
  reservePrepared,
} from "./pictures.ts";
import type { FileRow } from "./pictures.ts";
import { readFile, storeBytes, StorageError } from "./storage.ts";

export type KeptPicture = PictureForClaude & { id: string };
type Reader = { user: SignedInUser; signal: AbortSignal };

export async function openKeptPicture(id: string, reader: Reader): Promise<KeptPicture> {
  return (
    (await openPrepared(id, reader)) ??
    waitForTurn(
      turnIn(`upload ${id}`, reader),
      async () => (await openPrepared(id, reader)) ?? keepUpload(await requireUpload(id, reader), reader),
    )
  );
}

export async function preparePages(ids: string[], reader: Reader): Promise<PreparedImage[]> {
  return Array.fromAsync(ids, async (id) => prepare(await requireUpload(id, reader), reader, PAGE_TILES));
}

async function prepare({ key }: FileRow, reader: Reader, maxTiles?: number): Promise<PreparedImage> {
  const { user, signal } = reader;
  const file = { bytes: async () => readFile(key, signal) };
  return waitForTurn(turnIn(`pictures of ${user.id}`, reader), async () => prepareImage(file, { maxTiles, signal }));
}

function turnIn(line: string, { signal }: Reader): Parameters<typeof waitForTurn>[0] {
  return { line, signal, endsLine: (error) => error instanceof StorageError };
}

async function openPrepared(id: string, { user, signal }: Reader): Promise<KeptPicture | null> {
  const known = await findPrepared(user.id, id);
  if (!known) {
    return null;
  }
  const { key, ...picture } = known;
  return { ...picture, data: await readFile(key, signal) };
}

async function requireUpload(id: string, { user }: Reader): Promise<FileRow> {
  const upload = await findUpload(user.id, id);
  if (!upload) {
    throw new PictureGoneError("There is no such upload.");
  }
  return upload;
}

async function keepUpload(upload: FileRow, reader: Reader): Promise<KeptPicture> {
  try {
    const { data, type, width, height } = await prepare(upload, reader);
    return await keep(upload, { data, type, width, height }, reader);
  } catch (error) {
    if (error instanceof UnreadableImageError || error instanceof TooManyPixelsError) {
      await deletePicture(upload.id);
    }
    throw error;
  }
}

async function keep(upload: FileRow, picture: PictureForClaude, { user, signal }: Reader): Promise<KeptPicture> {
  const { data, ...look } = picture;
  const { id, key } = requireRow(await reservePrepared(user, upload.id, { ...look, size: data.byteLength }));
  try {
    await storeBytes(key, { content: data, type: look.type }, signal);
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
