const END_OF_LINE = Symbol.for("floorfable.end-of-the-picture-line");

export async function waitForTurn<Result>(work: () => Promise<Result>, signal?: AbortSignal): Promise<Result> {
  const turn: unknown = Reflect.get(globalThis, END_OF_LINE);
  const { promise: isOver, resolve: endTurn } = Promise.withResolvers<null>();
  Reflect.set(globalThis, END_OF_LINE, waitForBoth(turn, isOver));
  try {
    await (signal ? unlessAborted(turn, signal) : turn);
    return await work();
  } finally {
    endTurn(null);
  }
}

async function waitForBoth(turn: unknown, isOver: Promise<null>): Promise<void> {
  await turn;
  await isOver;
}

async function unlessAborted(turn: unknown, signal: AbortSignal): Promise<void> {
  const { promise: aborted, reject } = Promise.withResolvers<never>();
  const leave = (): void => reject(signal.reason);
  signal.addEventListener("abort", leave, { once: true });
  try {
    signal.throwIfAborted();
    await Promise.race([turn, aborted]);
    signal.throwIfAborted();
  } finally {
    signal.removeEventListener("abort", leave);
  }
}
