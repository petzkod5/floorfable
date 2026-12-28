import type { ReadingProblem } from "../../lib/readings.ts";
import { drawThumbnail, prepareImage, UnreadableImageError } from "../image.ts";
import { TooManyPixelsError } from "../open-picture.ts";
import { addPrepared, deletePicture, findPrepared, findUpload, PictureGoneError } from "../pictures.ts";
import type { PreparedPicture } from "../pictures.ts";
import { readingKey } from "../read-plan.ts";
import { changeReadingsOf } from "../readings/change-readings.ts";
import { readFile, storeBytes } from "../storage.ts";
import { whileClaimed } from "./claims.ts";
import { BEFORE_A_CALL, keepTrying } from "./keep-trying.ts";
import { reportProblem } from "./report-problem.ts";
import { savePrepared, saveUnprepared } from "./save-prepared.ts";
import type { KnownPicture } from "./save-prepared.ts";
import { noteStorageTrouble } from "./storage-trouble.ts";
import type { TakenTask } from "./take-task.ts";

export async function prepareTask(task: TakenTask): Promise<void> {
  await whileClaimed({ on: "reading_tasks", claim: task.claim }, async (cancelled) => {
    try {
      const picture = await openPicture(task, cancelled);
      if (picture) {
        await keepTrying(async () => savePrepared(task, picture), BEFORE_A_CALL);
      }
    } catch (error) {
      if (!cancelled.aborted) {
        await saveUnprepared(task, problemOf(error));
      }
    }
  });
}

export function problemOf(error: unknown): ReadingProblem {
  if (error instanceof UnreadableImageError || error instanceof TooManyPixelsError) {
    return "unreadable-picture";
  }
  noteStorageTrouble(error);
  reportProblem("A picture couldn't be prepared", error);
  return "interrupted";
}

async function openPicture(task: TakenTask, cancelled: AbortSignal): Promise<KnownPicture | null> {
  const known = await keepTrying(
    async () => findPrepared(task.userId, task.pictureId ?? task.uploadId ?? ""),
    BEFORE_A_CALL,
  );
  return known ? recognize(known, cancelled) : prepareUpload(task, cancelled);
}

async function recognize({ id, key, ...look }: PreparedPicture, cancelled: AbortSignal): Promise<KnownPicture> {
  return { id, isNew: false, questionKey: readingKey({ ...look, data: await readFile(key, cancelled) }) };
}

async function prepareUpload(task: TakenTask, cancelled: AbortSignal): Promise<KnownPicture | null> {
  const { userId, uploadId } = task;
  const upload = uploadId === null ? null : await keepTrying(async () => findUpload(userId, uploadId), BEFORE_A_CALL);
  if (!upload) {
    throw new PictureGoneError("The picture of a task isn't there.");
  }
  const image = await prepareImage(
    { bytes: async () => readFile(upload.key, cancelled) },
    { maxTiles: undefined, signal: cancelled },
  );
  const { data, type, width, height } = image;
  const look = { type, width, height, thumbnail: await drawThumbnail(image), size: data.byteLength };
  const row = await keepTrying(
    async () => changeReadingsOf(userId, async () => addPrepared(userId, upload.id, look)),
    BEFORE_A_CALL,
  );
  if (row === "no-account") {
    return null;
  }
  try {
    await storeBytes(row.key, { content: data, type }, cancelled);
    return { id: row.id, isNew: true, questionKey: readingKey(image) };
  } catch (error) {
    await deletePicture(row.id);
    throw error;
  }
}
