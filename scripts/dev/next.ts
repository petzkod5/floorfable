import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { once } from "node:events";
import { argv, env, execPath } from "node:process";
import { fileURLToPath } from "node:url";

const NEXT = fileURLToPath(import.meta.resolve("next/dist/bin/next"));
const SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP"] as const;

export async function runNext(settings: Record<string, string>): Promise<void> {
  const next = spawn(execPath, [NEXT, "dev", "-H", "127.0.0.1", ...argv.slice(2)], {
    stdio: "inherit",
    env: { ...env, ...settings },
  });
  for (const signal of SIGNALS) {
    process.on(signal, () => {
      next.kill(signal);
    });
  }
  await once(next, "exit");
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
