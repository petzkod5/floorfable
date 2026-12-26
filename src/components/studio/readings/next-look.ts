export async function untilNextLook(milliseconds: number, signal?: AbortSignal): Promise<void> {
  await passed(milliseconds, signal);
  signal?.throwIfAborted();
  if (document.hidden && signal) {
    await seenAgain(signal);
    signal.throwIfAborted();
  }
}

async function passed(milliseconds: number, signal: AbortSignal | undefined): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<null>();
  const wake = (): void => resolve(null);
  const timer = setTimeout(wake, milliseconds);
  signal?.addEventListener("abort", wake, { once: true });
  await promise;
  clearTimeout(timer);
  signal?.removeEventListener("abort", wake);
}

async function seenAgain(signal: AbortSignal): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<null>();
  const isOver = new AbortController();
  const wake = (): void => {
    if (!document.hidden || signal.aborted) {
      resolve(null);
    }
  };
  document.addEventListener("visibilitychange", wake, { signal: isOver.signal });
  signal.addEventListener("abort", wake, { signal: isOver.signal });
  await promise;
  isOver.abort();
}
