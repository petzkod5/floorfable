import { randomUUID } from "node:crypto";

import { sql } from "kysely";

import { currentDatabase } from "../current-database.ts";
import { isHeld, NEW_LEASE } from "../worker/claims.ts";

export async function beginCleaning(): Promise<string | null> {
  const claim = randomUUID();
  const { numAffectedRows } = await sql`
    UPDATE cleaning SET claim = ${claim}, lease_until = ${NEW_LEASE}, began_at = clock_timestamp()
    WHERE began_at NOT BETWEEN clock_timestamp() - interval '1 hour' AND clock_timestamp()
      AND (lease_until IS NULL OR lease_until <= clock_timestamp())
  `.execute(currentDatabase());
  return numAffectedRows === 1n ? claim : null;
}

export async function isStillCleaning(claim: string): Promise<boolean> {
  const { numAffectedRows } = await sql`
    UPDATE cleaning SET lease_until = ${NEW_LEASE} WHERE ${isHeld("cleaning", claim)}
  `.execute(currentDatabase());
  return numAffectedRows === 1n;
}

export async function endCleaning(claim: string): Promise<void> {
  await currentDatabase()
    .updateTable("cleaning")
    .set({ claim: null, lease_until: null })
    .where("claim", "=", claim)
    .execute();
}
