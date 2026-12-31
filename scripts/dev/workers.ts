import type { ChildProcess } from "node:child_process";
import { watch } from "node:fs";
import path from "node:path";

import { startNode, untilOver } from "./child.ts";
import type { Settings } from "./child.ts";

type Workers = { stop: (signal: NodeJS.Signals) => void; untilOver: () => Promise<void> };

const ROOT = path.join(import.meta.dirname, "../..");
const COMMAND = ["--env-file-if-exists=.env.local", path.join(ROOT, "scripts/worker.ts")];
const WATCHED = ["src/lib", "src/server"];
const SAME_CHANGE_MS = 200;

export function keepWorker(settings: Settings): Workers {
  const start = (): ChildProcess => startNode(COMMAND, { ...settings, NODE_ENV: "development" });
  const workers = [start()];
  const stopWatching = watchFor(() => {
    workers.at(-1)?.kill("SIGTERM");
    workers.push(start());
  });
  return {
    stop: (signal) => {
      stopWatching();
      for (const worker of workers) {
        worker.kill(signal);
      }
    },
    untilOver: async () => {
      await Promise.all(workers.map(async (worker) => untilOver(worker)));
    },
  };
}

function watchFor(onChange: () => void): () => void {
  let timer: NodeJS.Timeout | undefined;
  const wait = (): void => {
    clearTimeout(timer);
    timer = setTimeout(onChange, SAME_CHANGE_MS);
  };
  const watchers = WATCHED.map((folder) => watch(path.join(ROOT, folder), { recursive: true }, wait));
  return () => {
    clearTimeout(timer);
    for (const watcher of watchers) {
      watcher.close();
    }
  };
}
