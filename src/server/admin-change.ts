import type { DatabaseSync } from "node:sqlite";

import { mayOpenPanel } from "../lib/access-rules.ts";
import type { AuditAction } from "../lib/audit.ts";
import type { User } from "../lib/user.ts";
import { transactAlone } from "./db.ts";
import { findStillSignedIn } from "./people.ts";
import type { SignedInUser } from "./people.ts";

export type Admin = SignedInUser;
export type AuditEntry = {
  action: AuditAction;
  about: string | null;
  before: string | null;
  after: string | null;
  signedOut?: number;
};
export type AdminChange<Result> = {
  isAllowed: (admin: User, database: DatabaseSync) => boolean;
  apply: (database: DatabaseSync, admin: User) => { result: Result; entry: AuditEntry | null };
};

export class NoLongerAdminError extends Error {
  override name = "NoLongerAdminError";
}

export async function changeAsAdmin<Result>(
  asked: Admin,
  { isAllowed, apply }: AdminChange<Result>,
): Promise<Result | "not-allowed"> {
  return transactAlone((database) => {
    const admin = findStillAdmin(database, asked);
    if (!admin) {
      throw new NoLongerAdminError();
    }
    if (!isAllowed(admin, database)) {
      return "not-allowed";
    }
    const { result, entry } = apply(database, admin);
    if (entry) {
      saveEntry(database, admin.email, entry);
    }
    return result;
  });
}

function findStillAdmin(database: DatabaseSync, asked: Admin): User | null {
  const user = findStillSignedIn(database, asked);
  return user && mayOpenPanel(user.role) ? user : null;
}

function saveEntry(
  database: DatabaseSync,
  admin: string,
  { action, about, before, after, signedOut }: AuditEntry,
): void {
  database
    .prepare(`INSERT INTO audit_log (at, admin, action, about, value_before, value_after, signed_out)
       VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run(Date.now(), admin, action, about, before, after, signedOut ?? null);
}
