import type { DatabaseSync } from "node:sqlite";

import type { User } from "../lib/user.ts";
import { transactAlone } from "./db.ts";
import { findPerson, letIn } from "./people.ts";

type AuditEntry = {
  action: "changed-new-accounts";
  about: string | null;
  before: string | null;
  after: string | null;
};
export type AdminChange = {
  isAllowed: (admin: User, database: DatabaseSync) => boolean;
  apply: (database: DatabaseSync) => AuditEntry | null;
};

export async function changeAsAdmin(adminId: string, { isAllowed, apply }: AdminChange): Promise<boolean> {
  return transactAlone((database) => {
    const person = findPerson(database, adminId);
    const admin = person && letIn(adminId, person);
    if (!admin || !isAllowed(admin, database)) {
      return false;
    }
    const entry = apply(database);
    if (entry) {
      saveEntry(database, admin.email, entry);
    }
    return true;
  });
}

function saveEntry(database: DatabaseSync, admin: string, { action, about, before, after }: AuditEntry): void {
  database
    .prepare("INSERT INTO audit_log (at, admin, action, about, value_before, value_after) VALUES (?, ?, ?, ?, ?, ?)")
    .run(Date.now(), admin, action, about, before, after);
}
