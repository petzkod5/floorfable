import type { DatabaseSync } from "node:sqlite";

import { z } from "zod";

import { answerSignIn, roleOf } from "../lib/access-rules.ts";
import type { Account, Person, SignInRefusal } from "../lib/access-rules.ts";
import type { User } from "../lib/user.ts";
import { writeAlone } from "./db.ts";
import { findSuperAdmins } from "./super-admins.ts";

const idSchema = z.object({ id: z.string() });
const personSchema = z
  .object({ email: z.string(), emailVerified: z.number(), is_admin: z.number(), is_blocked: z.number() })
  .transform(({ email, emailVerified, is_admin: isAdmin, is_blocked: isBlocked }): Person => ({
    email,
    isConfirmed: emailVerified === 1,
    isAdmin: isAdmin === 1,
    isBlocked: isBlocked === 1,
  }));

export function findPerson(database: DatabaseSync, userId: string): Person | null {
  const row = database.prepare("SELECT email, emailVerified, is_admin, is_blocked FROM users WHERE id = ?").get(userId);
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
  const answer = answerSignIn(account);
  return answer === "yes" ? { id, email, role } : answer;
}

export async function writeWhileLetIn<Result>(
  userId: string,
  write: (database: DatabaseSync) => Result,
): Promise<Result | "signed-out"> {
  return writeAlone((database) => (typeof letIn(database, userId) === "string" ? "signed-out" : write(database)));
}

function findAccount(database: DatabaseSync, id: string): Account | null {
  const person = findPerson(database, id);
  return person && { ...person, id, role: roleOf(person, findSuperAdmins()) };
}
