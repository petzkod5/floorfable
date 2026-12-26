import { Readable } from "node:stream";
import { finished } from "node:stream/promises";
import { ReadableStream } from "node:stream/web";

import { giveUpAfter } from "./give-up-after.ts";
import { StorageError } from "./storage.ts";

type Chunk = Uint8Array<ArrayBuffer>;
type Reader = ReadableStreamDefaultReader<Chunk>;
type Send = (content: Readable, signal: AbortSignal) => Promise<void>;
type Watch = { start: () => void; pause: () => void };

const PATIENCE_WITH_SENDER_MS = 30_000;
const PATIENCE_WITH_STORAGE_MS = 20_000;

export class BrokenUploadError extends Error {
  override name = "BrokenUploadError";
}

export async function passOn(body: NonNullable<Request["body"]>, size: number, send: Send): Promise<void> {
  const reader = body.getReader();
  const { promise: isSilent, reject } = Promise.withResolvers<never>();
  const storage = watchFor(() => reject(new StorageError("The storage was silent for too long during an upload.")));
  const content = Readable.fromWeb(takeExactly(reader, size, storage));
  const sending = new AbortController();
  storage.start();
  try {
    await Promise.race([Promise.all([finished(content), send(content, sending.signal)]), isSilent]);
  } finally {
    storage.pause();
    sending.abort();
    reader.releaseLock();
    content.destroy();
  }
}

function watchFor(onSilence: () => void): Watch {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const pause = (): void => clearTimeout(timer);
  const start = (): void => {
    pause();
    timer = setTimeout(onSilence, PATIENCE_WITH_STORAGE_MS);
  };
  return { start, pause };
}

function takeExactly(reader: Reader, size: number, storage: Watch): ReadableStream<Chunk> {
  let left = size;
  return new ReadableStream(
    {
      pull: async (controller) => {
        storage.pause();
        const chunk = await readNext(reader);
        storage.start();
        left -= chunk?.byteLength ?? 0;
        if (left < 0 || (!chunk && left > 0)) {
          throw new BrokenUploadError(`An upload of ${size} bytes was off by ${-left}.`);
        }
        if (chunk) {
          controller.enqueue(chunk);
        } else {
          controller.close();
        }
      },
    },
    { highWaterMark: 0 },
  );
}

async function readNext(reader: Reader): Promise<Chunk | undefined> {
  try {
    const { value } = await giveUpAfter(
      PATIENCE_WITH_SENDER_MS,
      reader.read(),
      () => new Error("Nothing arrived for too long."),
    );
    return value;
  } catch (error) {
    throw new BrokenUploadError("An upload broke off.", { cause: error });
  }
}
