import { randomUUID } from "node:crypto";

import { sql } from "kysely";
import type { RawBuilder } from "kysely";
import { afterAll, beforeAll } from "vitest";

import { openDatabase } from "../server/database.ts";
import { requireSetting } from "../server/env.ts";

type TestDatabase = { url: string; drop: () => Promise<void> };

export function tempDatabase(): Readonly<{ url: string }> {
  const temp = { url: "", drop: doNothing };

  beforeAll(async () => {
    Object.assign(temp, await createDatabase("migrated"));
  });

  afterAll(async () => temp.drop());

  return temp;
}

export async function createDatabase(template: "migrated" | "template0"): Promise<TestDatabase> {
  const name = `test_${randomUUID()}`;
  await askServer(sql`CREATE DATABASE ${sql.id(name)} TEMPLATE ${sql.id(template)} STRATEGY file_copy`);
  return {
    url: requireSetting("TEST_POSTGRES_URL").replace(/[^/]+$/u, name),
    drop: async () => askServer(sql`DROP DATABASE ${sql.id(name)} WITH (FORCE)`),
  };
}

async function doNothing(): Promise<void> {
  await Promise.resolve();
}

async function askServer(request: RawBuilder<unknown>): Promise<void> {
  const server = openDatabase(requireSetting("TEST_POSTGRES_URL"), 1);
  try {
    await request.execute(server);
  } finally {
    await server.destroy();
  }
}
