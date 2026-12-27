import type { ChildProcess } from "node:child_process";
import { argv } from "node:process";
import { fileURLToPath } from "node:url";

import { startNode, untilOver } from "./child.ts";
import type { Settings } from "./child.ts";
import { keepWorker } from "./workers.ts";

const NEXT = fileURLToPath(import.meta.resolve("next/dist/bin/next"));
const SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP"] as const;

export async function runApp(settings: Settings): Promise<void> {
  const next = startNode([NEXT, "dev", "-H", "127.0.0.1", ...argv.slice(2)], settings);
  const workers = keepWorker(settings);
  const isStopping = new AbortController();
  const stop = (signal: NodeJS.Signals): void => {
    isStopping.abort();
    next.kill(signal);
    workers.stop(signal);
  };
  for (const signal of SIGNALS) {
    process.on(signal, stop);
  }
  await untilOver(next);
  if (!isStopping.signal.aborted) {
    workers.stop("SIGTERM");
  }
  await workers.untilOver();
  endLike(next);
}

function endLike({ exitCode, signalCode }: ChildProcess): void {
  if (signalCode === null) {
    process.exitCode = exitCode ?? 1;
    return;
  }
  for (const signal of SIGNALS) {
    process.removeAllListeners(signal);
  }
  process.kill(process.pid, signalCode);
}
