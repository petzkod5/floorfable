import type { DatabaseSync } from "node:sqlite";

import type { User } from "../lib/user.ts";
import { transactAlone } from "./db.ts";
import { findPerson, letIn } from "./people.ts";

export type Admin = User & { sessionId: string };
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

export class SessionEndedError extends Error {
  override name = "SessionEndedError";
}

export async function changeAsAdmin(asked: Admin, { isAllowed, apply }: AdminChange): Promise<boolean> {
  return transactAlone((database) => {
    const admin = findStillSignedIn(database, asked);
    if (!admin) {
      throw new SessionEndedError();
    }
    if (!isAllowed(admin, database)) {
      return false;
    }
    const entry = apply(database);
    if (entry) {
      saveEntry(database, admin.email, entry);
    }
    return true;
  });
}

function findStillSignedIn(database: DatabaseSync, { id, sessionId }: Admin): User | null {
  const session = database
    .prepare("SELECT 1 FROM sessions WHERE id = ? AND userId = ? AND expiresAt > ?")
    .get(sessionId, id, new Date().toISOString());
  const person = session ? findPerson(database, id) : null;
  return person && letIn(id, person);
}

function saveEntry(database: DatabaseSync, admin: string, { action, about, before, after }: AuditEntry): void {
  database
    .prepare("INSERT INTO audit_log (at, admin, action, about, value_before, value_after) VALUES (?, ?, ?, ?, ?, ?)")
    .run(Date.now(), admin, action, about, before, after);
}
