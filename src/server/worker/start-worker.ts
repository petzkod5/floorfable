import { closeDatabases } from "../current-database.ts";
import { stopIfRefused, stopUnlessMigrated } from "../stop-if-refused.ts";
import { readStorageSettings } from "../storage-settings.ts";
import { checkSuperAdmins } from "../super-admins.ts";
import { readCallsAtOnce } from "./calls-at-once.ts";
import { runWorker } from "./run-worker.ts";

const STOP_SIGNALS = ["SIGTERM", "SIGINT", "SIGHUP"];

export async function startWorker(): Promise<void> {
  const stop = stopSignal();
  await stopIfRefused("The worker can't start with these settings:", () => {
    readStorageSettings();
    readCallsAtOnce();
    checkSuperAdmins();
  });
  await stopUnlessMigrated();
  console.info("Waiting for plans to read.");
  await runWorker(stop);
  await closeDatabases();
}

function stopSignal(): AbortSignal {
  const controller = new AbortController();
  const stop = (): void => {
    for (const signal of STOP_SIGNALS) {
      process.removeListener(signal, stop);
    }
    console.info("Finishing what is under way. Another signal stops the worker at once.");
    controller.abort();
  };
  for (const signal of STOP_SIGNALS) {
    process.on(signal, stop);
  }
  return controller.signal;
}
