import { sql } from "kysely";
import type { RawBuilder } from "kysely";

import { currentDatabase, transact } from "../current-database.ts";
import { forgetOldTries } from "../lockout.ts";

type IsMine = () => Promise<boolean>;
type Expired = { table: "sessions" | "verifications" | "rate_limits"; isOver: RawBuilder<boolean> };

const LONGEST_REQUEST_LIMIT_MS = 60 * 60_000;
const AT_ONCE = 10_000;
const HAS_EXPIRED = sql<boolean>`"expiresAt" <= clock_timestamp()`;

export async function deleteExpiredSignIns(isMine: IsMine): Promise<void> {
  const isOldLimit = sql<boolean>`"lastRequest" <= ${Date.now() - LONGEST_REQUEST_LIMIT_MS}`;
  await deleteInParts({ table: "sessions", isOver: HAS_EXPIRED }, isMine);
  await deleteInParts({ table: "verifications", isOver: HAS_EXPIRED }, isMine);
  await deleteInParts({ table: "rate_limits", isOver: isOldLimit }, isMine);
  await transact(async () => ((await isMine()) ? forgetOldTries() : undefined));
}

async function deleteInParts(expired: Expired, isMine: IsMine): Promise<void> {
  const deleted = await transact(async () => ((await isMine()) ? deletePart(expired) : 0));
  if (deleted === AT_ONCE) {
    await deleteInParts(expired, isMine);
  }
}

async function deletePart({ table, isOver }: Expired): Promise<number> {
  const { numAffectedRows } = await sql`
    DELETE FROM ${sql.table(table)} WHERE id IN (
      SELECT id FROM ${sql.table(table)} WHERE ${isOver} LIMIT ${AT_ONCE} FOR UPDATE SKIP LOCKED
    )
  `.execute(currentDatabase());
  return Number(numAffectedRows);
}
