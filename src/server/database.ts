import { Socket } from "node:net";

import { Kysely, PostgresDialect } from "kysely";
import { Pool, TypeOverrides, types } from "pg";
import type { PoolClient } from "pg";

import type { Tables } from "./tables.ts";

export type Database = Kysely<Tables>;
type Options = { connections?: number; longestSilenceMs?: number };

const USUAL_CONNECTIONS = 10;
const USUAL_SILENCE_MS = 35_000;
const LIMITS = {
  connectionTimeoutMillis: 10_000,
  idle_in_transaction_session_timeout: 10_000,
  lock_timeout: 15_000,
  statement_timeout: 30_000,
};

const pools = new WeakMap<Database, Pool>();
const columnTypes = new TypeOverrides();
columnTypes.setTypeParser(types.builtins.INT8, Number);

export function openDatabase(
  connectionString: string,
  { connections = USUAL_CONNECTIONS, longestSilenceMs = USUAL_SILENCE_MS }: Options = {},
): Database {
  const pool = new Pool({ connectionString, max: connections, keepAlive: true, types: columnTypes, ...LIMITS });
  pool.on("error", noteLostConnection);
  pool.on("connect", (client) => endOnceSilentFor(longestSilenceMs, client));
  pool.on("acquire", (client) => {
    client.on("error", noteLostConnection);
  });
  pool.on("release", (_, client) => {
    client.off("error", noteLostConnection);
  });
  const database = new Kysely<Tables>({ dialect: new PostgresDialect({ pool }) });
  pools.set(database, pool);
  return database;
}

export async function withPatientDatabase<Result>(
  connectionString: string,
  work: (database: Database) => Promise<Result>,
): Promise<Result> {
  const database = openDatabase(connectionString, { connections: 1, longestSilenceMs: 0 });
  try {
    return await work(database);
  } finally {
    await database.destroy();
  }
}

export function poolOf(database: Database): Pool {
  const pool = pools.get(database);
  if (!pool) {
    throw new Error("Only a database from openDatabase has a pool.");
  }
  return pool;
}

function endOnceSilentFor(milliseconds: number, { connection: { stream } }: PoolClient): void {
  if (stream instanceof Socket) {
    stream.setTimeout(milliseconds, () => {
      stream.destroy(new Error(`Postgres didn't answer for ${milliseconds / 1000} seconds.`));
    });
  }
}

function noteLostConnection({ message }: Error): void {
  console.warn(`A database connection was lost: ${message}`);
}
