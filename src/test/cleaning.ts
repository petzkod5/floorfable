import { sql } from "kysely";
import type { RawBuilder } from "kysely";
import { expect, vi } from "vitest";

import { cleanUp } from "../server/cleaning/clean-up.ts";
import { currentDatabase } from "../server/current-database.ts";

type Column = { table: string; column: string };

const HAS_ONE_ROW_A_DAY = "usage_events";

export async function cleanAfter(time: string): Promise<void> {
  await letTimePass(time);
  await cleanNow();
}

export async function cleanNow(): Promise<void> {
  const problems = await problemsWhileCleaning();

  expect(problems).toStrictEqual([]);
}

export async function problemsWhileCleaning(): Promise<string[]> {
  const log = vi.spyOn(console, "error").mockReturnValue();
  try {
    await cleanUp(new AbortController().signal);
    return log.mock.calls.map((words: unknown[]) => words.join(" "));
  } finally {
    log.mockRestore();
  }
}

export async function letTimePass(time: string): Promise<void> {
  const database = currentDatabase();
  const { rows } = await sql<Column>`
    SELECT table_name AS "table", column_name AS "column" FROM information_schema.columns
    WHERE table_schema = 'public' AND data_type = 'timestamp with time zone'
      AND table_name <> ${HAS_ONE_ROW_A_DAY}
  `.execute(database);
  await Array.fromAsync(rows, async (column) => moveBack(column, time).execute(database));
}

function moveBack({ table, column }: Column, time: string): RawBuilder<unknown> {
  const moved = sql.ref(column);
  return sql`UPDATE ${sql.table(table)} SET ${moved} = ${moved} - ${time}::interval WHERE ${moved} > 'epoch'`;
}
