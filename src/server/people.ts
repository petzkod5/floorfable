import type { DatabaseSync } from "node:sqlite";

import { z } from "zod";

import { answerSignIn, roleOf } from "../lib/access-rules.ts";
import type { Person } from "../lib/access-rules.ts";
import type { User } from "../lib/user.ts";
import { findSuperAdmins } from "./super-admins.ts";

const idSchema = z.object({ id: z.string() });
const personSchema = z
  .object({ email: z.string(), emailVerified: z.number() })
  .transform(({ email, emailVerified }) => ({ email, isConfirmed: emailVerified === 1 }));

export function findPerson(database: DatabaseSync, userId: string): Person | null {
  const row = database.prepare("SELECT email, emailVerified FROM users WHERE id = ?").get(userId);
  return row ? personSchema.parse(row) : null;
}

export function findUnconfirmedAccount(database: DatabaseSync, email: string): string | null {
  const row = database.prepare("SELECT id FROM users WHERE email = ? AND emailVerified = 0").get(email.toLowerCase());
  return row ? idSchema.parse(row).id : null;
}

export function hasConfirmedAccount(database: DatabaseSync, email: string): boolean {
  return database.prepare("SELECT 1 FROM users WHERE email = ? AND emailVerified = 1").get(email) !== undefined;
}

export function letIn(id: string, person: Person): User | null {
  if (answerSignIn(person) !== "yes") {
    return null;
  }
  return { id, email: person.email, role: roleOf(person, findSuperAdmins()) };
}
