import { Kysely, PostgresDialect } from "kysely";
import { Pool, TypeOverrides, types } from "pg";

import type { Tables } from "./tables.ts";

export type Database = Kysely<Tables>;

const USUAL_CONNECTIONS = 10;
const LIMITS = {
  connectionTimeoutMillis: 10_000,
  idle_in_transaction_session_timeout: 10_000,
  lock_timeout: 15_000,
  statement_timeout: 30_000,
};

const columnTypes = new TypeOverrides();
columnTypes.setTypeParser(types.builtins.INT8, Number);

export function openDatabase(connectionString: string, connections = USUAL_CONNECTIONS): Database {
  const pool = new Pool({ connectionString, max: connections, keepAlive: true, types: columnTypes, ...LIMITS });
  pool.on("error", noteLostConnection);
  pool.on("acquire", (client) => {
    client.on("error", noteLostConnection);
  });
  pool.on("release", (_, client) => {
    client.off("error", noteLostConnection);
  });
  return new Kysely<Tables>({ dialect: new PostgresDialect({ pool }) });
}

function noteLostConnection({ message }: Error): void {
  console.warn(`A database connection was lost: ${message}`);
}
