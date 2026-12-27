import { randomUUID } from "node:crypto";

import { sql } from "kysely";
import type { RawBuilder } from "kysely";
import { afterAll, beforeAll } from "vitest";

import { closeDatabases, currentDatabase } from "../server/current-database.ts";
import { openDatabase } from "../server/database.ts";
import { requireSetting } from "../server/env.ts";
import { fingerprint } from "../server/fingerprint.ts";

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

export async function alterDatabase(change: string): Promise<void> {
  const name = requireSetting("DATABASE_URL").replace(/^.*\//u, "");
  await askServer(sql`ALTER DATABASE ${sql.id(name)} ${sql.raw(change)}`);
  await closeDatabases();
}

export async function tracesOf(id: string, email: string, fable: string): Promise<object | undefined> {
  const { rows } = await sql<object>`
    SELECT (SELECT count(*) FROM users WHERE id = ${id}) + (SELECT count(*) FROM sessions WHERE "userId" = ${id})
      + (SELECT count(*) FROM accounts WHERE "userId" = ${id}) + (SELECT count(*) FROM verifications WHERE value = ${id})
      + (SELECT count(*) FROM fables WHERE user_id = ${id})
      + (SELECT count(*) FROM password_tries WHERE person = ${fingerprint(email)})
      AS traces, (SELECT count(*) FROM fable_floors WHERE fable_id = ${fable}) AS pictures
  `.execute(currentDatabase());
  return rows[0];
}

async function doNothing(): Promise<void> {
  await Promise.resolve();
}

async function askServer(request: RawBuilder<unknown>): Promise<void> {
  const server = openDatabase(requireSetting("TEST_POSTGRES_URL"), { connections: 1 });
  try {
    await request.execute(server);
  } finally {
    await server.destroy();
  }
}
