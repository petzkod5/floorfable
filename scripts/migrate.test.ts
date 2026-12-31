import { sql } from "kysely";
import { describe, expect, it, onTestFinished } from "vitest";

import { openDatabase } from "../src/server/database.ts";
import type { Database } from "../src/server/database.ts";
import { assertMigrated, migrate } from "../src/server/migrate.ts";
import { createDatabase } from "../src/test/database.ts";

const FIRST = { name: "homes", sql: "CREATE TABLE homes (id integer); CREATE TABLE rooms (id integer);" };
const SECOND = { name: "first-home", sql: "INSERT INTO homes VALUES (1);" };
const BROKEN = { name: "broken", sql: "INSERT INTO homes VALUES (2); INSERT INTO nowhere VALUES (1);" };

async function openEmpty(): Promise<Database> {
  const { url, drop } = await createDatabase("template0");
  const database = openDatabase(url);
  onTestFinished(async () => {
    await database.destroy();
    await drop();
  });
  return database;
}

function waitForLock(mode: "ExclusiveLock" | "ShareLock", isGranted: boolean): string {
  return `DO $$ BEGIN
    WHILE NOT EXISTS (
      SELECT FROM pg_locks JOIN pg_database ON pg_database.oid = pg_locks.database
      WHERE datname = current_database() AND locktype = 'advisory' AND mode = '${mode}' AND granted = ${isGranted}
    ) LOOP PERFORM pg_sleep(0.01); END LOOP;
  END $$;`;
}

async function countHomes(database: Database): Promise<unknown[]> {
  const { rows } = await sql`SELECT count(*) AS homes FROM homes`.execute(database);
  return rows;
}

describe("changing the database's tables", () => {
  it("applies each migration once when two run at the same time, and the app waits for them", async () => {
    const database = await openEmpty();
    const slow = { name: "slow", sql: waitForLock("ShareLock", false) };
    const running = [1, 2].map(async () => migrate(database, [FIRST, slow, SECOND]));
    await sql.raw(waitForLock("ExclusiveLock", true)).execute(database);
    await assertMigrated(database, [FIRST, slow, SECOND]);
    const applied = await Promise.all(running);

    expect(applied.flat()).toStrictEqual(["homes", "slow", "first-home"]);
    await expect(countHomes(database)).resolves.toStrictEqual([{ homes: 1 }]);
  });

  it("keeps nothing of a run that fails", async () => {
    const database = await openEmpty();
    await migrate(database, [FIRST]);

    await expect(migrate(database, [FIRST, SECOND, BROKEN])).rejects.toThrow("nowhere");
    await expect(countHomes(database)).resolves.toStrictEqual([{ homes: 0 }]);
    await expect(assertMigrated(database, [FIRST])).resolves.toBeUndefined();
  });

  it("refuses a database that is older or newer than the app", async () => {
    const database = await openEmpty();

    await expect(assertMigrated(database, [FIRST])).rejects.toThrow("older");

    await migrate(database, [FIRST, SECOND]);

    await expect(assertMigrated(database, [FIRST, SECOND, BROKEN])).rejects.toThrow("older");

    await expect(assertMigrated(database, [FIRST])).resolves.toBeUndefined();

    await sql`UPDATE schema_migrations SET name = 'other' WHERE version = 1`.execute(database);

    await expect(assertMigrated(database, [FIRST])).rejects.toThrow("newer");
    await expect(migrate(database, [FIRST])).rejects.toThrow("newer");
  });
});
