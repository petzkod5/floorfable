import { randomUUID } from "node:crypto";
import { hostname } from "node:os";

import type { WorkerConfig } from "../config.ts";
import { createFetcher } from "../http.ts";
import { judgeNextStored } from "../images/judge-stored.ts";
import { consoleLogger as log } from "../log.ts";
import { publishNextPick } from "../models/publish-pick.ts";
import type { Source } from "../sources.ts";
import type { Services } from "./open-services.ts";
import { Worker } from "./worker.ts";

export type WorkerSetup = {
  config: WorkerConfig;
  sources: readonly Source[];
  services: Services;
  signal: AbortSignal;
  mirrorImages: () => Promise<{ claimed: number }>;
};

export function createWorker({ config, services, ...setup }: WorkerSetup): Worker {
  const { userAgent, requestDelayMs, concurrency, leaseMs, refreshMs, retryMs, rugHeightCm } = config;
  return new Worker({
    ...setup,
    pool: services.pool,
    publishModels: async () => publishNextPick({ ...services, log }),
    judgePictures: async () => judgeNextStored(services),
    owner: `${hostname()}-${randomUUID()}`,
    concurrency,
    leaseMs,
    timing: { refreshMs, retryMs },
    rugHeightCm,
    createHttp: (stop) => createFetcher({ userAgent, delayMs: requestDelayMs, signal: stop }),
    log,
  });
}
