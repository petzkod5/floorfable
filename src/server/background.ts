import { leaveTransaction } from "./current-database.ts";

const running = new Set<Promise<void>>();

export function runInBackground(task: () => Promise<unknown>): void {
  void track(logFailure(task));
}

export async function finishBackground(): Promise<void> {
  if (running.size > 0) {
    await Promise.all(running);
    await finishBackground();
  }
}

async function track(run: Promise<void>): Promise<void> {
  running.add(run);
  await run;
  running.delete(run);
}

async function logFailure(task: () => Promise<unknown>): Promise<void> {
  try {
    await leaveTransaction(task);
  } catch (error) {
    console.error("Something that runs after an answer was sent failed:", error);
  }
}
