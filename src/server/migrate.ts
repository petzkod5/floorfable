import { sql } from "kysely";
import type { Transaction } from "kysely";
import { DatabaseError } from "pg";

import { withPatientDatabase } from "./database.ts";
import type { Database } from "./database.ts";
import { MIGRATIONS } from "./migrations/index.ts";
import type { Migration } from "./migrations/migration.ts";
import type { Tables } from "./tables.ts";

const MIGRATION_LOCK = 203_000_001;
const EXCLUSIVE = sql.raw("pg_advisory_xact_lock");
const SHARED = sql.raw("pg_advisory_xact_lock_shared");
const LOCK_NOT_AVAILABLE = "55P03";

export async function migrateDatabase(connectionString: string): Promise<string[]> {
  return withPatientDatabase(connectionString, migrate);
}

export async function assertDatabaseMigrated(connectionString: string): Promise<void> {
  await withPatientDatabase(connectionString, assertMigrated);
}

export async function migrate(database: Database, migrations = MIGRATIONS): Promise<string[]> {
  return database.transaction().execute(async (transaction) => {
    await waitForMigrations(transaction, EXCLUSIVE);
    await sql`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version integer PRIMARY KEY,
        name text NOT NULL,
        applied_at timestamptz(3) NOT NULL DEFAULT now()
      )
    `.execute(transaction);
    const applied = await readApplied(transaction);
    refuseNewer(applied, migrations);
    const missing = migrations.slice(applied.length);
    await applyInTurn(transaction, missing, applied.length + 1);
    return missing.map(({ name }) => name);
  });
}

export async function assertMigrated(database: Database, migrations = MIGRATIONS): Promise<void> {
  const applied = await database.transaction().execute(async (transaction) => {
    await waitForMigrations(transaction, SHARED);
    return (await hasMigrations(transaction)) ? readApplied(transaction) : [];
  });
  refuseOtherVersion(applied, migrations);
}

export async function assertStillMigrated(transaction: Database): Promise<void> {
  refuseOtherVersion(await readApplied(transaction), MIGRATIONS);
}

function refuseOtherVersion(applied: string[], migrations: readonly Migration[]): void {
  refuseRenamed(applied, migrations);
  if (applied.length < migrations.length) {
    throw new Error(
      `The database is older than this version of Floorfable: it's at ${applied.length} and has to be at ${migrations.length}. Run "npm run migrate" first.`,
    );
  }
}

async function waitForMigrations(transaction: Transaction<Tables>, lock: typeof EXCLUSIVE): Promise<void> {
  await sql`SET LOCAL statement_timeout = 0`.execute(transaction);
  await sql`SET LOCAL lock_timeout = '1min'`.execute(transaction);
  try {
    await sql`SELECT ${lock}(${MIGRATION_LOCK})`.execute(transaction);
  } catch (error) {
    if (error instanceof DatabaseError && error.code === LOCK_NOT_AVAILABLE) {
      throw new Error("Another migration of the database has been running for more than a minute.", { cause: error });
    }
    throw error;
  }
}

export async function hasMigrations(transaction: Database): Promise<boolean> {
  const { rows } = await sql<{ table: string | null }>`
    SELECT to_regclass('schema_migrations')::text AS "table"
  `.execute(transaction);
  return rows.some(({ table }) => table !== null);
}

async function readApplied(transaction: Database): Promise<string[]> {
  const rows = await transaction.selectFrom("schema_migrations").select("name").orderBy("version").execute();
  return rows.map(({ name }) => name);
}

function refuseNewer(applied: string[], migrations: readonly Migration[]): void {
  const unknown = applied.find((name, index) => name !== migrations[index]?.name);
  if (unknown !== undefined) {
    throw new Error(
      `The database is newer than this version of Floorfable, which doesn't know its migration "${unknown}".`,
    );
  }
}

function refuseRenamed(applied: string[], migrations: readonly Migration[]): void {
  const renamed = applied.find((name, index) => index < migrations.length && name !== migrations[index]?.name);
  if (renamed !== undefined) {
    throw new Error(
      `The database is newer than this version of Floorfable, which doesn't know its migration "${renamed}".`,
    );
  }
}

async function applyInTurn(
  transaction: Transaction<Tables>,
  [migration, ...later]: readonly Migration[],
  version: number,
): Promise<void> {
  if (!migration) {
    return;
  }
  const { name } = migration;
  await sql.raw(migration.sql).execute(transaction);
  await transaction.insertInto("schema_migrations").values({ version, name }).execute();
  await applyInTurn(transaction, later, version + 1);
}
