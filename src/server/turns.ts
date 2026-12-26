import { AsyncLocalStorage } from "node:async_hooks";

import { BUSY } from "../lib/auth-messages.ts";

type Work<Result> = () => Promise<Result>;
type Line = { atOnce: number; free: number; waiting: Set<(isCalled: boolean) => void> };

const MOST_WAITING = 100;
const LONGEST_WAIT_MS = 10_000;
const LONGEST_TURN_MS = 30_000;

const lines = new Map<string, Line>();
const senders = new AsyncLocalStorage<AbortSignal>();

export async function leaveLinesWith<Result>(sender: AbortSignal, work: Work<Result>): Promise<Result> {
  return senders.run(sender, work);
}

export async function takeTurn<Result>(name: string, work: Work<Result>, atOnce = 1): Promise<Result | typeof BUSY> {
  const line = lines.get(name) ?? { atOnce, free: atOnce, waiting: new Set() };
  lines.set(name, line);
  if (!(await isCalled(line))) {
    return BUSY;
  }
  let isMine = true;
  const pass = (): void => {
    if (isMine) {
      isMine = false;
      callNext(name, line);
    }
  };
  const timer = setTimeout(pass, LONGEST_TURN_MS);
  try {
    return await work();
  } finally {
    clearTimeout(timer);
    pass();
  }
}

async function isCalled(line: Line): Promise<boolean> {
  if (line.free > 0) {
    line.free -= 1;
    return true;
  }
  const sender = senders.getStore();
  if (line.waiting.size >= MOST_WAITING || sender?.aborted === true) {
    return false;
  }
  const { promise: isMyTurn, resolve } = Promise.withResolvers<boolean>();
  const leave = (): void => {
    line.waiting.delete(resolve);
    resolve(false);
  };
  line.waiting.add(resolve);
  const timer = setTimeout(leave, LONGEST_WAIT_MS);
  sender?.addEventListener("abort", leave);
  try {
    return await isMyTurn;
  } finally {
    clearTimeout(timer);
    sender?.removeEventListener("abort", leave);
  }
}

function callNext(name: string, line: Line): void {
  const [next] = line.waiting;
  if (next) {
    line.waiting.delete(next);
    next(true);
    return;
  }
  line.free += 1;
  if (line.free === line.atOnce) {
    lines.delete(name);
  }
}
