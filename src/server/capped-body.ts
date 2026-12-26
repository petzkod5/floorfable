type Body = ReadableStream<Uint8Array<ArrayBuffer>>;
type Chunks = AsyncGenerator<Uint8Array, void>;
type Cap = { maxBytes: number; refusal: Response };

const MOST_DISCARDED_BYTES = 100 * 1024 * 1024;
const LONGEST_DISCARD_MS = 30_000;

class TooLargeError extends Error {
  override name = "TooLargeError";
}

export async function readCapped<Content>(
  { body, headers }: Request,
  { maxBytes, refusal }: Cap,
  read: (capped: Response) => Promise<Content>,
): Promise<Content | Response> {
  if (body && Number(headers.get("content-length") ?? 0) > maxBytes) {
    return answerThenDiscard(refusal, body);
  }
  try {
    return await read(new Response(body && streamOf(cap(body, maxBytes)), { headers }));
  } catch (error) {
    if (body && error instanceof TooLargeError) {
      return answerThenDiscard(refusal, body);
    }
    throw error;
  }
}

async function* cap(body: Body, maxBytes: number): Chunks {
  let left = maxBytes;
  for await (const chunk of body.values({ preventCancel: true })) {
    left -= chunk.byteLength;
    if (left < 0) {
      throw new TooLargeError();
    }
    yield chunk;
  }
}

function answerThenDiscard(refusal: Response, body: Body): Response {
  const headers = new Headers(refusal.headers);
  headers.set("connection", "close");
  return new Response(streamOf(refuseThenDiscard(refusal, body)), { status: refusal.status, headers });
}

async function* refuseThenDiscard(refusal: Response, body: Body): Chunks {
  yield new Uint8Array(await refusal.arrayBuffer());
  await discard(body);
}

async function discard(body: Body): Promise<void> {
  let left = MOST_DISCARDED_BYTES;
  const nowhere = new WritableStream<Uint8Array>({
    write: ({ byteLength }) => {
      left -= byteLength;
      if (left < 0) {
        throw new TooLargeError();
      }
    },
  });
  const signal = AbortSignal.timeout(LONGEST_DISCARD_MS);
  await body.pipeTo(nowhere, { signal, preventCancel: true }).catch(() => null);
}

function streamOf(chunks: Chunks): ReadableStream<Uint8Array> {
  return new ReadableStream({
    pull: async (controller) => {
      const next = await chunks.next();
      if (next.done === true) {
        controller.close();
      } else {
        controller.enqueue(next.value);
      }
    },
  });
}
