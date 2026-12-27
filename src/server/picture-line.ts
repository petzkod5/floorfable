type Line = { free: number; waiting: Set<() => void> };
type Turn = { line: string; places?: number; signal?: AbortSignal | undefined };

const lines = new Map<string, Line>();

export async function waitForTurn<Result>(
  { line: name, places = 1, signal }: Turn,
  work: () => Promise<Result>,
): Promise<Result> {
  signal?.throwIfAborted();
  const line = lines.get(name) ?? { free: places, waiting: new Set() };
  lines.set(name, line);
  await enter(line, signal);
  try {
    return await work();
  } finally {
    callNext(line);
    if (line.free === places) {
      lines.delete(name);
    }
  }
}

async function enter(line: Line, signal: AbortSignal | undefined): Promise<void> {
  if (line.free > 0) {
    line.free -= 1;
    return;
  }
  const { promise: isMyTurn, resolve, reject } = Promise.withResolvers<null>();
  const start = (): void => resolve(null);
  const hangUp = (): void => {
    line.waiting.delete(start);
    reject(signal?.reason);
  };
  line.waiting.add(start);
  signal?.addEventListener("abort", hangUp, { once: true });
  try {
    await isMyTurn;
  } finally {
    signal?.removeEventListener("abort", hangUp);
  }
}

function callNext(line: Line): void {
  const [first] = line.waiting;
  if (first) {
    line.waiting.delete(first);
    first();
  } else {
    line.free += 1;
  }
}
