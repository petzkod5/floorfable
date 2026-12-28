import type { Logger } from "../log.ts";
import type { Source } from "../sources.ts";
import type { Worker } from "./worker.ts";

export type Once = {
  worker: Worker;
  sources: readonly Source[];
  mirrorImages: () => Promise<{ claimed: number }>;
  log: Logger;
  signal: AbortSignal;
};

export async function runOnce({ worker, sources, mirrorImages, log, signal }: Once): Promise<boolean> {
  const results = await Array.fromAsync(sources, async ({ id }) => {
    if (signal.aborted) {
      return false;
    }
    const run = await worker.runNext({ sourceId: id, evenIfNotDue: true });
    if (!run) {
      log.warn(`${id}: another worker is reading it, so it was left alone.`);
    }
    return run?.status === "success";
  });
  for await (const { claimed } of batches(mirrorImages, signal)) {
    if (claimed === 0) {
      break;
    }
  }
  return results.every(Boolean) && !signal.aborted;
}

async function* batches(mirrorImages: Once["mirrorImages"], signal: AbortSignal): AsyncGenerator<{ claimed: number }> {
  while (!signal.aborted) {
    yield mirrorImages();
  }
}
