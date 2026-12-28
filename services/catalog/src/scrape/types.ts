import type { Adapters } from "../adapters/types.ts";
import type { Pool } from "../database.ts";
import type { HttpClient } from "../http-types.ts";
import type { FinishedStatus, RunCounts, Timing } from "../ingest/types.ts";
import type { Logger } from "../log.ts";

export type ScrapeDeps = {
  pool: Pool;
  http: HttpClient;
  log: Logger;
  signal?: AbortSignal | undefined;
  timing: Timing;
  rugHeightCm: number | null;
  adapters?: Partial<Adapters> | undefined;
};

export type RunResult = { status: FinishedStatus; error: string | null } & RunCounts;
