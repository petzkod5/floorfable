export async function askWorker(worker: Worker, question: unknown, cancelled?: AbortSignal): Promise<unknown> {
  const { promise, resolve, reject } = Promise.withResolvers<unknown>();
  worker.addEventListener("message", ({ data }: MessageEvent<unknown>) => resolve(data));
  worker.addEventListener("error", ({ message }) => reject(new Error(message)));
  cancelled?.addEventListener("abort", () => reject(new Error("Nobody needs the answer any more.")));
  worker.postMessage(question, { transfer: [] });
  try {
    return await promise;
  } finally {
    worker.terminate();
  }
}
