import { sql } from "kysely";
import { describe, expect, it, vi } from "vitest";

import { openDatabase } from "../server/database.ts";
import { assertMigrated } from "../server/migrate.ts";
import { tempDatabase } from "./database.ts";
import { eventually } from "./eventually.ts";

describe("a connection to the database", () => {
  const temp = tempDatabase();

  it("goes on after Postgres ends a transaction that did nothing for too long", async () => {
    const log = vi.spyOn(console, "warn").mockReturnValue();
    const database = openDatabase(temp.url);
    const idle = database.transaction().execute(async (transaction) => {
      await sql`SET LOCAL idle_in_transaction_session_timeout = 20`.execute(transaction);
      await eventually(() => expect(log).toHaveBeenCalledWith(expect.stringContaining("lost")));
      await sql`SELECT 1`.execute(transaction);
    });

    await expect(idle).rejects.toThrow("not queryable");
    await expect(assertMigrated(database)).resolves.toBeUndefined();

    await database.destroy();
  });
});
