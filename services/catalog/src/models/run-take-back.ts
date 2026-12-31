import process from "node:process";
import { parseArgs } from "node:util";

import { loadDatabaseUrl, loadStorageConfig } from "../config.ts";
import { openPool } from "../database.ts";
import type { Pool } from "../database.ts";
import { hasText } from "../has-text.ts";
import { consoleLogger as log } from "../log.ts";
import { assertMigrated } from "../migrate.ts";
import { S3Storage } from "../storage.ts";
import { allowModelsAgain, takeBackModels } from "./take-back-models.ts";

const BAD_ARGUMENTS_EXIT_CODE = 2;

export async function runTakeBack(): Promise<void> {
  const { source, undo = false } = parseArgs({
    options: { source: { type: "string" }, undo: { type: "boolean" } },
  }).values;
  if (!hasText(source)) {
    log.error("Say which store, such as --source medley.");
    process.exitCode = BAD_ARGUMENTS_EXIT_CODE;
    return;
  }
  const pool = openPool(loadDatabaseUrl(), 1);
  try {
    await assertMigrated(pool);
    if (!(await (undo ? allowAgain(pool, source) : takeBack(pool, source)))) {
      log.error(`The catalog has no store called "${source}".`);
      process.exitCode = BAD_ARGUMENTS_EXIT_CODE;
    }
  } finally {
    await pool.end();
  }
}

async function takeBack(pool: Pool, source: string): Promise<boolean> {
  const storage = new S3Storage(loadStorageConfig());
  try {
    const taken = await takeBackModels({ pool, storage }, source);
    if (taken) {
      log.info(
        `Took back the 3D models of ${taken.products} products from ${source} and deleted ${taken.files} public files. No more are made or published until --undo.`,
      );
    }
    return taken !== null;
  } finally {
    storage.close();
  }
}

async function allowAgain(pool: Pool, source: string): Promise<boolean> {
  const isKnown = await allowModelsAgain(pool, source);
  if (isKnown) {
    log.info(
      `${source} may have 3D models again once the worker has restarted, if modelRightsConfirmed is set. Its picked models are then published again.`,
    );
  }
  return isKnown;
}
