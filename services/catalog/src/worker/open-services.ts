import type { WorkerConfig } from "../config.ts";
import { openPool } from "../database.ts";
import type { Pool } from "../database.ts";
import { syncSources } from "../ingest/sync-sources.ts";
import { assertMigrated } from "../migrate.ts";
import type { Source } from "../sources.ts";
import { S3Storage } from "../storage.ts";

export type Services = { pool: Pool; storage: S3Storage };

export async function openServices(config: WorkerConfig, sources: readonly Source[]): Promise<Services> {
  const pool = openPool(config.databaseUrl);
  await assertMigrated(pool);
  await syncSources(pool, sources, config.mirrorUnconfirmed);
  const storage = new S3Storage(config.storage);
  if (config.storage.manageBucket) {
    await storage.prepareBucket();
  }
  return { pool, storage };
}
