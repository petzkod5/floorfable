import { setTimeout as pause } from "node:timers/promises";

import { sql } from "kysely";
import { describe, expect, it } from "vitest";

import { openDatabase } from "../server/database.ts";
import { assertMigrated } from "../server/migrate.ts";
import { tempDatabase } from "./database.ts";

describe("a connection to the database", () => {
  const temp = tempDatabase();

  it("goes on after Postgres ends a transaction that did nothing for too long", async () => {
    const database = openDatabase(temp.url);
    const idle = database.transaction().execute(async (transaction) => {
      await sql`SET LOCAL idle_in_transaction_session_timeout = 20`.execute(transaction);
      await pause(200);
      await sql`SELECT 1`.execute(transaction);
    });

    await expect(idle).rejects.toThrow("not queryable");
    await expect(assertMigrated(database)).resolves.toBeUndefined();

    await database.destroy();
  });
});
