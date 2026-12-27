import { sql } from "kysely";
import { describe, expect, it } from "vitest";

import { openDatabase } from "../server/database.ts";
import { assertMigrated } from "../server/migrate.ts";
import { tempDatabase } from "./database.ts";
import { eventually } from "./eventually.ts";

describe("a connection to the database", () => {
  const temp = tempDatabase();

  it("goes on after Postgres ends a transaction that did nothing for too long", async () => {
    const database = openDatabase(temp.url);
    const idle = database.transaction().execute(async (transaction) => {
      const { rows } = await sql<{ id: number }>`SELECT pg_backend_pid() AS id`.execute(transaction);
      const left = sql`SELECT FROM pg_stat_activity WHERE pid = ${rows[0]?.id}`;
      await sql`SET LOCAL idle_in_transaction_session_timeout = 20`.execute(transaction);
      await eventually(async () => expect(left.execute(database)).resolves.toHaveProperty("rows", []));
      await sql`SELECT 1`.execute(transaction);
    });

    await expect(idle).rejects.toThrow("not queryable");
    await expect(assertMigrated(database)).resolves.toBeUndefined();

    await database.destroy();
  });
});
