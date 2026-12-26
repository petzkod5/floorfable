import type { AuditAction } from "../lib/audit.ts";
import { currentDatabase } from "./current-database.ts";

export type AuditEntry = {
  action: AuditAction;
  about: string | null;
  before: string | null;
  after: string | null;
  signedOut?: number;
};

export async function saveEntry(who: string, entry: AuditEntry): Promise<void> {
  const { action, about, before, after, signedOut } = entry;
  await currentDatabase()
    .insertInto("audit_log")
    .values({
      at: new Date(),
      admin: who,
      action,
      about,
      value_before: before,
      value_after: after,
      signed_out: signedOut ?? null,
    })
    .execute();
}
