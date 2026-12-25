import type { DatabaseSync } from "node:sqlite";

import { z } from "zod";

import { answerSignIn, roleOf } from "../lib/access-rules.ts";
import type { Account, Person, SignInRefusal } from "../lib/access-rules.ts";
import type { User } from "../lib/user.ts";
import { writeAlone } from "./db.ts";
import { readSettings } from "./settings.ts";
import { findSuperAdmins } from "./super-admins.ts";

export type SignedInUser = User & { sessionId: string };

const idSchema = z.object({ id: z.string() });
const personSchema = z
  .object({
    email: z.string(),
    isConfirmed: z.number(),
    isAdmin: z.number(),
    isBlocked: z.number(),
    isException: z.number(),
  })
  .transform(({ email, isConfirmed, isAdmin, isBlocked, isException }): Person => ({
    email,
    isConfirmed: isConfirmed === 1,
    isAdmin: isAdmin === 1,
    isBlocked: isBlocked === 1,
    isException: isException === 1,
  }));

export function findPerson(database: DatabaseSync, userId: string): Person | null {
  const row = database
    .prepare(
      `SELECT email, emailVerified AS isConfirmed, is_admin AS isAdmin, is_blocked AS isBlocked,
         is_exception AS isException
       FROM users WHERE id = ?`,
    )
    .get(userId);
  return row ? personSchema.parse(row) : null;
}

export function findUnconfirmedAccount(database: DatabaseSync, email: string): string | null {
  const row = database.prepare("SELECT id FROM users WHERE email = ? AND emailVerified = 0").get(email.toLowerCase());
  return row ? idSchema.parse(row).id : null;
}

export function findConfirmedAccount(database: DatabaseSync, id: string): Account | null {
  const account = findAccount(database, id);
  return account?.isConfirmed === true ? account : null;
}

export function hasConfirmedAccount(database: DatabaseSync, email: string): boolean {
  return database.prepare("SELECT 1 FROM users WHERE email = ? AND emailVerified = 1").get(email) !== undefined;
}

export function letIn(database: DatabaseSync, id: string): User | SignInRefusal | "NO_ACCOUNT" {
  const account = findAccount(database, id);
  if (!account) {
    return "NO_ACCOUNT";
  }
  const { email, role } = account;
  const answer = answerSignIn(readSettings(database), account);
  return answer === "yes" ? { id, email, role } : answer;
}

export function findStillSignedIn(database: DatabaseSync, { id, sessionId }: SignedInUser): User | null {
  const session = database
    .prepare("SELECT 1 FROM sessions WHERE id = ? AND userId = ? AND expiresAt > ?")
    .get(sessionId, id, new Date().toISOString());
  const user = session ? letIn(database, id) : "NO_ACCOUNT";
  return typeof user === "string" ? null : user;
}

export async function writeWhileSignedIn<Result>(
  user: SignedInUser,
  write: (database: DatabaseSync) => Result,
): Promise<Result | "signed-out"> {
  return writeAlone((database) => (findStillSignedIn(database, user) ? write(database) : "signed-out"));
}

function findAccount(database: DatabaseSync, id: string): Account | null {
  const person = findPerson(database, id);
  return person && { ...person, id, role: roleOf(person, findSuperAdmins()) };
}
