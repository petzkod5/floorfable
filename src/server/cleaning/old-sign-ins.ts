import { sql } from "kysely";

import { currentDatabase } from "../current-database.ts";
import { forgetOldTries } from "../lockout.ts";

const LONGEST_REQUEST_LIMIT_MS = 60 * 60_000;

export async function deleteExpiredSignIns(): Promise<void> {
  const database = currentDatabase();
  await sql`
    DELETE FROM sessions WHERE id IN (
      SELECT id FROM sessions WHERE "expiresAt" <= clock_timestamp() FOR UPDATE SKIP LOCKED
    )
  `.execute(database);
  await sql`
    DELETE FROM verifications WHERE id IN (
      SELECT id FROM verifications WHERE "expiresAt" <= clock_timestamp() FOR UPDATE SKIP LOCKED
    )
  `.execute(database);
  await sql`
    DELETE FROM rate_limits WHERE id IN (
      SELECT id FROM rate_limits WHERE "lastRequest" <= ${Date.now() - LONGEST_REQUEST_LIMIT_MS}
      FOR UPDATE SKIP LOCKED
    )
  `.execute(database);
  await forgetOldTries();
}
