import { randomUUID } from "node:crypto";
import { env } from "node:process";

import { onTestFinished } from "vitest";

import { openPool } from "../../src/database.ts";
import type { Pool } from "../../src/database.ts";
import { migrate } from "../../src/migrate.ts";
import { requireSetting } from "../../src/settings.ts";

export async function createDatabase(): Promise<Pool> {
  const adminUrl = requireSetting(env, "TEST_DATABASE_URL");
  const admin = openPool(adminUrl, 1);
  const name = `catalog_${randomUUID().replaceAll("-", "")}`;
  await admin.query(`CREATE DATABASE ${name}`);
  const url = new URL(adminUrl);
  url.pathname = `/${name}`;
  const pool = openPool(url.href);
  onTestFinished(async () => {
    await pool.end();
    await admin.query(`DROP DATABASE ${name} WITH (FORCE)`);
    await admin.end();
  });
  await migrate(pool);
  return pool;
}
