import { setTimeout as pause } from "node:timers/promises";

export async function rest(milliseconds: number, woken: AbortSignal): Promise<void> {
  await pause(milliseconds, null, { signal: woken }).catch(() => null);
}
