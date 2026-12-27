import { sql } from "kysely";

import { currentDatabase, transact } from "../current-database.ts";
import { holdPerson } from "../people.ts";

export async function changeDesignsOf<Result>(
  userId: string,
  change: () => Promise<Result> | Result,
): Promise<Result | "no-account"> {
  return transact(async () => {
    if (!(await holdPerson(userId))) {
      return "no-account";
    }
    await endLostDesigns(userId);
    return change();
  });
}

export async function noteLostDesigns(): Promise<void> {
  const { rows } = await sql<{ userId: string }>`
    SELECT DISTINCT user_id AS "userId" FROM designs
    WHERE claim IS NOT NULL AND state = 'asking' AND lease_until <= clock_timestamp()
  `.execute(currentDatabase());
  await Promise.all(rows.map(async ({ userId }) => changeDesignsOf(userId, () => null)));
}

export async function endLostDesigns(userId: string): Promise<void> {
  await sql`
    UPDATE designs SET state = 'failed', problem = 'interrupted', claim = NULL, lease_until = NULL
    WHERE user_id = ${userId} AND state = 'asking' AND lease_until <= clock_timestamp()
  `.execute(currentDatabase());
}
