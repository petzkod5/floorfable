type Waiting = { start: () => void; leave: (reason: unknown) => void };
type Line = { free: number; waiting: Set<Waiting> };
type Turn = {
  line: string;
  places?: number;
  signal?: AbortSignal | undefined;
  endsLine?: (error: unknown) => boolean;
};

declare global {
  var picturesInLine: Map<string, Line> | undefined;
}

export async function waitForTurn<Result>(
  { line: name, places = 1, signal, endsLine }: Turn,
  work: () => Promise<Result>,
): Promise<Result> {
  signal?.throwIfAborted();
  const lines = sharedLines();
  const line = lines.get(name) ?? { free: places, waiting: new Set() };
  lines.set(name, line);
  await enter(line, signal);
  try {
    return await work();
  } catch (error) {
    if (endsLine?.(error) === true) {
      sendAway(line, error);
    }
    throw error;
  } finally {
    callNext(line);
    if (line.free === places) {
      lines.delete(name);
    }
  }
}

function sharedLines(): Map<string, Line> {
  const lines = globalThis.picturesInLine ?? new Map<string, Line>();
  globalThis.picturesInLine = lines;
  return lines;
}

async function enter(line: Line, signal: AbortSignal | undefined): Promise<void> {
  if (line.free > 0) {
    line.free -= 1;
    return;
  }
  const { promise: isMyTurn, resolve, reject } = Promise.withResolvers<null>();
  const waiting = { start: () => resolve(null), leave: reject };
  const hangUp = (): void => {
    line.waiting.delete(waiting);
    reject(signal?.reason);
  };
  line.waiting.add(waiting);
  signal?.addEventListener("abort", hangUp, { once: true });
  try {
    await isMyTurn;
  } finally {
    signal?.removeEventListener("abort", hangUp);
  }
}

function sendAway({ waiting }: Line, reason: unknown): void {
  for (const { leave } of waiting) {
    leave(reason);
  }
  waiting.clear();
}

function callNext(line: Line): void {
  const [next] = line.waiting;
  if (next) {
    line.waiting.delete(next);
    next.start();
  } else {
    line.free += 1;
  }
}
