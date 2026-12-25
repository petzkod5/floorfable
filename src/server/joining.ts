import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

import { answerJoin, isListed, STRANGER } from "../lib/access-rules.ts";
import type { Answer, JoinRefusal } from "../lib/access-rules.ts";
import { db, transactAlone, writeAlone } from "./db.ts";
import { findPerson } from "./people.ts";
import { readSettings } from "./settings.ts";
import { findSuperAdmins } from "./super-admins.ts";

type JoinAnswer = Answer<JoinRefusal>;
type Kept = "password" | "nothing";

export async function answerStranger(): Promise<JoinAnswer> {
  return answerJoin(readSettings(await db()), STRANGER);
}

export function answerNewcomer(database: DatabaseSync, email: string): JoinAnswer {
  return answerJoin(readSettings(database), { isSuperAdmin: isListed(email, findSuperAdmins()) });
}

export async function confirmAccount(userId: string, kept: Kept): Promise<JoinAnswer> {
  return transactAlone((database) => {
    const person = findPerson(database, userId);
    if (!person || person.isConfirmed) {
      return "yes";
    }
    const answer = answerNewcomer(database, person.email);
    if (answer === "yes") {
      removeStrangers(database, userId, kept);
      database.prepare("UPDATE users SET emailVerified = 1 WHERE id = ?").run(userId);
    }
    return answer;
  });
}

export async function openForSuperAdmin(email: string): Promise<void> {
  if (!isListed(email, findSuperAdmins())) {
    return;
  }
  const now = new Date().toISOString();
  await writeAlone((database) =>
    database
      .prepare(
        `INSERT INTO users (id, name, email, emailVerified, createdAt, updatedAt) VALUES (?, ?, ?, 0, ?, ?)
         ON CONFLICT (email) DO NOTHING`,
      )
      .run(randomUUID(), email.replace(/@.*$/u, ""), email.toLowerCase(), now, now),
  );
}

function removeStrangers(database: DatabaseSync, userId: string, kept: Kept): void {
  database
    .prepare("DELETE FROM accounts WHERE userId = ? AND (providerId <> 'credential' OR ? = 'nothing')")
    .run(userId, kept);
  database.prepare("DELETE FROM sessions WHERE userId = ?").run(userId);
}
