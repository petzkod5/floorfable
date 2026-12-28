import process from "node:process";
import { parseArgs } from "node:util";

import { loadWorkerConfig } from "../config.ts";
import type { WorkerConfig } from "../config.ts";
import { createFetcher } from "../http.ts";
import { mirrorPending } from "../images/mirror.ts";
import type { Mirrored } from "../images/mirror.ts";
import { consoleLogger as log } from "../log.ts";
import { publishNextPick } from "../models/publish-pick.ts";
import { stopSignal } from "../shutdown.ts";
import { loadSources } from "../sources.ts";
import type { Source } from "../sources.ts";
import { createWorker } from "./create-worker.ts";
import { openServices } from "./open-services.ts";
import type { Services } from "./open-services.ts";
import { runOnce } from "./run-once.ts";

type Job = {
  config: WorkerConfig;
  sources: readonly Source[];
  chosen: readonly Source[];
  isOnce: boolean;
  services: Services;
  signal: AbortSignal;
};

const BAD_ARGUMENTS_EXIT_CODE = 2;

export async function runWorker(): Promise<void> {
  const { once: isOnce = false, source: only } = parseArgs({
    options: { once: { type: "boolean" }, source: { type: "string" } },
  }).values;
  const config = loadWorkerConfig();
  const sources = await loadSources(new URL("../../sources.json", import.meta.url));
  const chosen = sources.filter(({ enabled, id }) => enabled && (only ?? id) === id);
  const problem = only === undefined ? null : problemWith(only, { isOnce, sources, chosen });
  if (problem !== null) {
    log.error(problem);
    process.exitCode = BAD_ARGUMENTS_EXIT_CODE;
    return;
  }
  const signal = stopSignal(log);
  const services = await openServices(config, sources);
  await work({ config, sources, chosen, isOnce, services, signal });
  services.storage.close();
  await services.pool.end();
}

function problemWith(
  only: string,
  { isOnce, sources, chosen }: Pick<Job, "isOnce" | "sources" | "chosen">,
): string | null {
  if (chosen.length === 0) {
    const known = sources.map(({ id }) => id).join(", ");
    return `No source called "${only}" is switched on. The list has: ${known}.`;
  }
  return isOnce ? null : "--source only works together with --once. Without it, a worker reads every store.";
}

async function work({ config, sources, chosen, isOnce, services, signal }: Job): Promise<void> {
  const http = createFetcher({ userAgent: config.userAgent, delayMs: config.imageDelayMs, signal });
  const mirrorImages = async (): Promise<Mirrored> => mirrorPending({ ...services, http, log, signal });
  const publishModels = async (): Promise<boolean> => publishNextPick({ ...services, log });
  const worker = createWorker({ config, sources, pool: services.pool, signal, mirrorImages, publishModels });
  noteUnconfirmed(sources, config);
  noteUnconfirmedModels(sources, config);
  if (isOnce) {
    const allWell = await runOnce({ worker, sources: chosen, mirrorImages, log, signal });
    process.exitCode = allWell ? 0 : 1;
  } else {
    const enabled = sources.filter((source) => source.enabled);
    log.info(`Reading ${enabled.length} stores, ${config.concurrency} at a time.`);
    await worker.run();
  }
  await http.close();
}

function noteUnconfirmedModels(sources: readonly Source[], { modelUnconfirmed }: WorkerConfig): void {
  const unconfirmed = sources.filter(({ enabled, modelRightsConfirmed }) => enabled && !modelRightsConfirmed);
  if (modelUnconfirmed && unconfirmed.length > 0) {
    const names = unconfirmed.map(({ id }) => id).join(", ");
    log.warn(
      `Allowing 3D models of products from ${names} without confirmed rights, because CATALOG_MODEL_UNCONFIRMED is on. Don't do this in production.`,
    );
  }
}

function noteUnconfirmed(sources: readonly Source[], { mirrorUnconfirmed }: WorkerConfig): void {
  const unconfirmed = sources.filter(({ enabled, imageRightsConfirmed }) => enabled && !imageRightsConfirmed);
  if (unconfirmed.length > 0) {
    const names = unconfirmed.map(({ id }) => id).join(", ");
    log.warn(
      mirrorUnconfirmed
        ? `Mirroring pictures from ${names} without confirmed rights, because CATALOG_MIRROR_UNCONFIRMED is on. Don't do this in production.`
        : `Not mirroring pictures from ${names}: imageRightsConfirmed isn't set for them, so their products stay unpublished.`,
    );
  }
}
