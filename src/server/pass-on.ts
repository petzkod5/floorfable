import { Readable } from "node:stream";
import { finished } from "node:stream/promises";
import { ReadableStream } from "node:stream/web";

import { giveUpAfter } from "./give-up-after.ts";

type Chunk = Uint8Array<ArrayBuffer>;
type Reader = ReadableStreamDefaultReader<Chunk>;
type Send = (content: Readable, signal: AbortSignal) => Promise<void>;

const LONGEST_PAUSE_MS = 30_000;

export class BrokenUploadError extends Error {
  override name = "BrokenUploadError";
}

export async function passOn(body: NonNullable<Request["body"]>, size: number, send: Send): Promise<void> {
  const reader = body.getReader();
  const content = Readable.fromWeb(takeExactly(reader, size));
  const sending = new AbortController();
  try {
    await Promise.all([finished(content), send(content, sending.signal)]);
  } finally {
    sending.abort();
    reader.releaseLock();
    content.destroy();
  }
}

function takeExactly(reader: Reader, size: number): ReadableStream<Chunk> {
  let left = size;
  return new ReadableStream(
    {
      pull: async (controller) => {
        const chunk = await readNext(reader);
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
      LONGEST_PAUSE_MS,
      reader.read(),
      () => new Error("Nothing arrived for too long."),
    );
    return value;
  } catch (error) {
    throw new BrokenUploadError("An upload broke off.", { cause: error });
  }
}
