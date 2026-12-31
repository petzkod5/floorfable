import { finishBackground } from "../background.ts";
import { keepCleaning } from "../cleaning/keep-cleaning.ts";
import { closeDatabases } from "../current-database.ts";
import { readDesignLimits } from "../designs/design-limits.ts";
import { findAddress } from "../env.ts";
import { stopIfRefused, stopUnlessMigrated } from "../stop-if-refused.ts";
import { readStorageSettings } from "../storage-settings.ts";
import { checkSuperAdmins } from "../super-admins.ts";
import { keepAnswering } from "./assistant/keep-answering.ts";
import { readCallsAtOnce } from "./calls-at-once.ts";
import { keepDesigning } from "./design/keep-designing.ts";
import { runWorker } from "./run-worker.ts";

const STOP_SIGNALS = ["SIGTERM", "SIGINT", "SIGHUP"];
const SAME_SIGNAL_MS = 1000;

export async function startWorker(): Promise<void> {
  const stop = stopSignal();
  await stopIfRefused("The worker can't start with these settings:", () => {
    readStorageSettings();
    readCallsAtOnce();
    readDesignLimits();
    findAddress("CATALOG_API_URL");
    checkSuperAdmins();
  });
  await stopUnlessMigrated();
  console.info("Waiting for plans to read, designs to make and messages to answer.");
  await Promise.all([runWorker(stop), keepDesigning(stop), keepAnswering(stop), keepCleaning(stop)]);
  await finishBackground();
  await closeDatabases();
}

function stopSignal(): AbortSignal {
  const controller = new AbortController();
  const stop = (): void => {
    if (controller.signal.aborted) {
      return;
    }
    console.info("The worker finishes what is under way. Another signal stops it at once.");
    controller.abort();
    setTimeout(listenNoMore, SAME_SIGNAL_MS, stop).unref();
  };
  for (const signal of STOP_SIGNALS) {
    process.on(signal, stop);
  }
  return controller.signal;
}

function listenNoMore(stop: () => void): void {
  for (const signal of STOP_SIGNALS) {
    process.removeListener(signal, stop);
  }
}
